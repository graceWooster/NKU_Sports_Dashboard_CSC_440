from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import Client, TestCase
from openpyxl import Workbook, load_workbook

from Scraping import scrape_pages
from Scraping.schedule_scraper import parse_sidearm_schedule
from sports.models import SchoolSchedule


class AdminEndpointTests(TestCase):
    def setUp(self):
        self.client = Client(enforce_csrf_checks=True)
        self.staff = get_user_model().objects.create_user(
            username="staff",
            password="secure-test-password",
            is_staff=True,
        )

    def csrf_token(self):
        response = self.client.get("/api/admin/session/")
        self.assertEqual(response.status_code, 200)
        return response.json()["csrfToken"]

    def test_staff_can_sign_in_and_scrape_all_schools(self):
        csrf_token = self.csrf_token()
        login_response = self.client.post(
            "/api/admin/login/",
            data='{"username":"staff","password":"secure-test-password"}',
            content_type="application/json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        self.assertEqual(login_response.status_code, 200)
        self.assertTrue(login_response.json()["authenticated"])

        with patch(
            "sports.views.scrape_all_schools",
            return_value={"updated": ["nku"], "failed": []},
        ) as scrape:
            response = self.client.post(
                "/api/admin/scrape/",
                HTTP_X_CSRFTOKEN=login_response.json()["csrfToken"],
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "complete")
        scrape.assert_called_once_with()

    def test_non_staff_user_cannot_sign_in(self):
        get_user_model().objects.create_user(
            username="regular",
            password="secure-test-password",
        )
        response = self.client.post(
            "/api/admin/login/",
            data='{"username":"regular","password":"secure-test-password"}',
            content_type="application/json",
            HTTP_X_CSRFTOKEN=self.csrf_token(),
        )
        self.assertEqual(response.status_code, 401)

    def test_scraping_requires_staff_login(self):
        response = self.client.post(
            "/api/admin/scrape/",
            HTTP_X_CSRFTOKEN=self.csrf_token(),
        )
        self.assertEqual(response.status_code, 403)

    def test_workbook_status_returns_last_modified_time(self):
        with TemporaryDirectory() as temporary_directory:
            workbook_path = Path(temporary_directory) / "nku_stats.xlsx"
            workbook_path.write_bytes(b"workbook")

            with patch.dict(
                "sports.views.SCHOOL_WORKBOOKS",
                {"nku": workbook_path},
            ):
                response = Client().get("/api/workbook-status/?school=nku")

        self.assertEqual(response.status_code, 200)
        self.assertIn("last_updated", response.json())
        self.assertTrue(response.json()["last_updated"].endswith("+00:00"))

    def test_schedule_endpoint_returns_cached_games(self):
        SchoolSchedule.objects.create(
            school_id="nku",
            season="2026-27 Men's Basketball Schedule",
            source_url="https://nkunorse.com/sports/mens-basketball/schedule",
            games=[{
                "id": "game-1",
                "opponent": "UT Martin",
                "date": "Oct 14 (Wed)",
                "time": "5:30 PM",
                "location": "Highland Heights, Ky.",
                "result": "",
                "status": "upcoming",
                "home_away": "home",
            }],
        )

        response = self.client.get("/api/schedule/?school=nku")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["season"], "2026-27 Men's Basketball Schedule")
        self.assertEqual(response.json()["games"][0]["opponent"], "UT Martin")


class ScrapeWorkbookTests(TestCase):
    def create_stats_workbook(self, path, player_name):
        workbook = Workbook()
        sheet = workbook.active
        sheet.append(["#", "Player", "GP", "PTS"])
        sheet.append([1, player_name, 10, 100])
        workbook.save(path)

    def test_failed_scrape_preserves_existing_workbook(self):
        with TemporaryDirectory() as temporary_directory:
            root = Path(temporary_directory)
            output_path = root / "nku_stats.xlsx"
            self.create_stats_workbook(output_path, "Existing Player")
            original_bytes = output_path.read_bytes()

            with (
                patch.object(scrape_pages, "BASE_DIR", root),
                patch(
                    "Scraping.scrape_pages.scrape_static_site",
                    side_effect=RuntimeError("remote page unavailable"),
                ),
            ):
                with self.assertRaisesRegex(RuntimeError, "remote page unavailable"):
                    scrape_pages.scrape_school(
                        "nku",
                        {"url": "https://example.test", "prefix": "nku", "type": "static"},
                    )

            self.assertEqual(output_path.read_bytes(), original_bytes)

    def test_valid_scrape_replaces_existing_workbook(self):
        with TemporaryDirectory() as temporary_directory:
            root = Path(temporary_directory)
            output_path = root / "nku_stats.xlsx"
            self.create_stats_workbook(output_path, "Old Player")

            def scrape(_url, _prefix, destination):
                self.create_stats_workbook(destination, "New Player")

            with (
                patch.object(scrape_pages, "BASE_DIR", root),
                patch("Scraping.scrape_pages.scrape_static_site", side_effect=scrape),
            ):
                result = scrape_pages.scrape_school(
                    "nku",
                    {"url": "https://example.test", "prefix": "nku", "type": "static"},
                )

            self.assertEqual(result, output_path)
            workbook = load_workbook(output_path, read_only=True, data_only=True)
            try:
                self.assertEqual(workbook.active["B2"].value, "New Player")
            finally:
                workbook.close()


class ScheduleParsingTests(TestCase):
    def test_sidearm_schedule_parses_games_and_results(self):
        html = """
        <h2 class="sidearm-schedule-title">2026-27 Men's Basketball Schedule</h2>
        <div class="sidearm-schedule-game sidearm-schedule-home-game"
             data-game-id="101">
          <div class="sidearm-schedule-game-opponent-date">Nov 4 (Wed) 7 PM</div>
          <div class="sidearm-schedule-game-opponent-name">Example University</div>
          <div class="sidearm-schedule-game-location">Home Arena</div>
          <div class="sidearm-schedule-game-result">W, 80-70</div>
        </div>
        <div class="sidearm-schedule-game sidearm-schedule-away-game"
             data-game-id="102">
          <div class="sidearm-schedule-game-opponent-date">Nov 9 (Mon) 6 PM</div>
          <div class="sidearm-schedule-game-opponent-name">Other University</div>
        </div>
        """

        result = parse_sidearm_schedule(html)

        self.assertEqual(result["season"], "2026-27 Men's Basketball Schedule")
        self.assertEqual(len(result["games"]), 2)
        self.assertEqual(result["games"][0]["opponent"], "Example University")
        self.assertEqual(result["games"][0]["status"], "completed")
        self.assertEqual(result["games"][0]["home_away"], "home")
        self.assertEqual(result["games"][1]["status"], "upcoming")
        self.assertEqual(result["games"][1]["home_away"], "away")
