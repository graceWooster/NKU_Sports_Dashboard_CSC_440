import re

import requests
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

from .scrape_pages import school_configs


USER_AGENT = "Mozilla/5.0 NKU-Sports-Dashboard"
MONTH_PATTERN = re.compile(
    r"\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2}\b",
    re.IGNORECASE,
)
RESULT_PATTERN = re.compile(r"^(?:W|L|T)\s*,\s*\d", re.IGNORECASE)
TIME_PATTERN = re.compile(
    r"\b\d{1,2}(?::\d{2})?\s*(?:AM|PM|a\.m\.|p\.m\.)(?:\s+[A-Z]{2,4})?\b",
    re.IGNORECASE,
)


def _schedule_url(config):
    base_url = config["url"].split("/sports/", maxsplit=1)[0]
    return f"{base_url}/sports/mens-basketball/schedule"


def _season_title(soup):
    title = soup.select_one(".sidearm-schedule-title")
    if title:
        return title.get_text(" ", strip=True)
    heading = soup.find(["h1", "h2"], string=MONTH_PATTERN)
    return heading.get_text(" ", strip=True) if heading else ""


def parse_sidearm_schedule(html):
    soup = BeautifulSoup(html, "html.parser")
    season = _season_title(soup)
    games = []

    for index, card in enumerate(soup.select(".sidearm-schedule-game")):
        opponent = card.select_one(".sidearm-schedule-game-opponent-name")
        if opponent is None:
            continue

        date_element = card.select_one(".sidearm-schedule-game-opponent-date")
        result_element = card.select_one(".sidearm-schedule-game-result")
        location_element = card.select_one(".sidearm-schedule-game-location")
        card_classes = card.get("class", [])
        game_id = card.get("data-game-id") or f"game-{index + 1}"
        result = result_element.get_text(" ", strip=True) if result_element else ""

        games.append({
            "id": str(game_id),
            "opponent": opponent.get_text(" ", strip=True),
            "date": date_element.get_text(" ", strip=True) if date_element else "",
            "time": "",
            "location": location_element.get_text(" ", strip=True) if location_element else "",
            "result": result,
            "status": "completed" if result else "upcoming",
            "home_away": (
                "home" if "sidearm-schedule-home-game" in card_classes
                else "away" if "sidearm-schedule-away-game" in card_classes
                else "neutral"
            ),
        })

    if not games:
        raise ValueError("No schedule games were found on the official page.")

    return {"season": season, "games": games}


def _modern_page_schedule(page):
    title = page.locator("h1").first
    season = title.inner_text().strip() if title.count() else page.title()
    cards = page.locator("div.s-game-card__header.border-theme-border-light")
    games = []

    for index in range(cards.count()):
        card = cards.nth(index)
        details = card.evaluate(
            """element => {
                const text = node => node?.textContent?.trim() ?? '';
                const leaves = [...element.querySelectorAll('*')]
                    .filter(node => node.children.length === 0)
                    .map(text)
                    .filter(Boolean);
                const direction = text(element.querySelector('.s-stamp__text'));
                const opponent = text(element.querySelector(
                    '.text-theme-safe.s-text-paragraph-bold'
                ));
                return {
                    id: element.closest('[data-game-id]')?.getAttribute('data-game-id'),
                    direction,
                    opponent,
                    lines: leaves
                };
            }"""
        )
        if not details["opponent"]:
            continue

        date = next(
            (line for line in details["lines"] if MONTH_PATTERN.search(line)),
            "",
        )
        time = next(
            (line for line in details["lines"] if TIME_PATTERN.search(line)),
            "",
        )
        result = next(
            (line for line in details["lines"] if RESULT_PATTERN.match(line)),
            "",
        )

        games.append({
            "id": str(details["id"] or f"game-{index + 1}"),
            "opponent": details["opponent"],
            "date": date,
            "time": time,
            "location": "",
            "result": result,
            "status": "completed" if result else "upcoming",
            "home_away": (
                "home" if details["direction"].lower() == "vs"
                else "away" if details["direction"].lower() == "at"
                else "neutral"
            ),
        })

    if not games:
        raise ValueError("No schedule games were found on the official page.")

    return {"season": season, "games": games}


def _scrape_static_schedule(url):
    response = requests.get(
        url,
        timeout=30,
        headers={"User-Agent": USER_AGENT},
    )
    response.raise_for_status()
    return parse_sidearm_schedule(response.text)


def _scrape_dynamic_schedule(url):
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        try:
            page = browser.new_page()
            page.goto(url, wait_until="domcontentloaded", timeout=60000)
            page.locator("div.s-game-card__header.border-theme-border-light").first.wait_for(
                timeout=30000
            )
            return _modern_page_schedule(page)
        finally:
            browser.close()


def scrape_all_schedules():
    updated = []
    failed = []

    for school, config in school_configs.items():
        url = _schedule_url(config)
        try:
            schedule = (
                _scrape_dynamic_schedule(url)
                if config["type"] == "dynamic"
                else _scrape_static_schedule(url)
            )
            updated.append({
                "school": school,
                "season": schedule["season"],
                "source_url": url,
                "games": schedule["games"],
            })
        except Exception as error:
            failed.append({"school": school, "error": str(error)})

    return {"updated": updated, "failed": failed}
