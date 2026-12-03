import argparse
import logging
import tempfile
from pathlib import Path

from openpyxl import load_workbook

if __package__:
    from .static_scraper import scrape_static_site
else:
    from static_scraper import scrape_static_site

BASE_DIR = Path(__file__).resolve().parent.parent
logger = logging.getLogger(__name__)

school_configs = {
    "detroit": {
        "url": "https://detroittitans.com/sports/mens-basketball/stats/2025-26",
        "prefix": "dmtMensBasketballStats",
        "type": "static"
    },
    "nku": {
        "url": "https://nkunorse.com/sports/mens-basketball/stats?path=mbball",
        "prefix": "nkuMensBasketballStats",
        "type": "static"
    },
    "gbp": {
        "url": "https://greenbayphoenix.com/sports/mens-basketball/stats/2025-26",
        "prefix": "gbpMensBasketballStats",
        "type": "static"
    },
    "csu": {
        "url": "https://csuvikings.com/sports/mens-basketball/stats",
        "prefix": "csuMensBasketballStats",
        "type": "static"
    },
    "iui": {
        "url": "https://iuindyjags.com/sports/mens-basketball/stats/2025-2026",
        "prefix": "iuijMensBasketballStats",
        "type": "static"
    },
    "mke": {
        "url": "https://mkepanthers.com/sports/mens-basketball/stats/2025-26",
        "prefix": "mkeMensBasketballStats",
        "type": "static"
    },
    "niu": {
        "url": "https://niuhuskies.com/sports/mens-basketball/stats",
        "prefix": "niuMensBasketballStats",
        "type": "static"
    },
    "oakland": {
        "url": "https://goldengrizzlies.com/sports/mens-basketball/stats",
        "prefix": "ouMensBasketballStats",
        "type": "static"
    },
    "rmu": {
        "url": "https://rmucolonials.com/sports/mens-basketball/stats/2025-26?path=mbball",
        "prefix": "rmuMensBasketballStats",
        "type": "static"
    },
    "wsu": {
        "url": "https://wsuraiders.com/sports/mens-basketball/stats/2025-26",
        "prefix": "wsuMensBasketballStats",
        "type": "dynamic"
    },
    "pfu": {
        "url": "https://gomastodons.com/sports/mens-basketball/stats/2025-26",
        "prefix": "pfuMensBasketballStats",
        "type": "dynamic"
    },
    "ysu": {
        "url": "https://ysusports.com/sports/mens-basketball/stats/2025-26",
        "prefix": "ysuMensBasketballStats",
        "type": "dynamic"
    }
}


def _is_valid_stats_workbook(workbook_path):
    workbook = load_workbook(workbook_path, read_only=True, data_only=True)

    try:
        for sheet in workbook.worksheets:
            for row in sheet.iter_rows(min_row=1, max_row=5, values_only=True):
                headers = {
                    str(value).strip().upper()
                    for value in row
                    if value is not None
                }
                has_player = "PLAYER" in headers or "PLAYER NAME_PLAYER" in headers
                has_games = "GP" in headers or "GP_GP" in headers
                has_points = "PTS" in headers or "SCORING_PTS" in headers

                if has_player and has_games and has_points:
                    return True

        return False
    finally:
        workbook.close()


def scrape_school(school, config):
    output_path = BASE_DIR / f"{school}_stats.xlsx"

    # Keep the temporary workbook beside its destination so replacement is atomic.
    with tempfile.TemporaryDirectory(
        prefix=f".{school}-scrape-",
        dir=BASE_DIR,
    ) as temporary_directory:
        temporary_output = Path(temporary_directory) / output_path.name

        if config["type"] == "static":
            scrape_static_site(
                config["url"],
                config["prefix"],
                temporary_output,
            )
        else:
            if __package__:
                from .playwright_scraper import scrape_dynamic_site
            else:
                from playwright_scraper import scrape_dynamic_site

            scrape_dynamic_site(
                config["url"],
                config["prefix"],
                temporary_output,
            )

        if not temporary_output.is_file():
            raise RuntimeError("The scraper did not create an Excel workbook.")

        if not _is_valid_stats_workbook(temporary_output):
            raise RuntimeError(
                "The scraped workbook did not contain recognizable player statistics."
            )

        temporary_output.replace(output_path)

    return output_path


def scrape_all_schools():
    updated = []
    failed = []

    for school, config in school_configs.items():
        try:
            scrape_school(school, config)
            updated.append(school)
        except Exception as error:
            logger.exception("Scraping failed for %s", school)
            failed.append({"school": school, "error": str(error)})

    return {"updated": updated, "failed": failed}



def main():
    parser = argparse.ArgumentParser(
        description="Scrape configured school basketball statistics."
    )

    parser.add_argument(
        "school",
        choices=["all"] + list(school_configs.keys()),
        nargs="?",
        default="all",
        help="School to scrape, or all schools."
    )

    args = parser.parse_args()

    schools_to_scrape = (
        school_configs.items()
        if args.school == "all"
        else [(args.school, school_configs[args.school])]
    )

    for school, config in schools_to_scrape:
        print(f"\nScraping {school}...")
        try:
            output_path = scrape_school(school, config)
            print(f"Finished scraping {school}: {output_path}")
        except Exception as error:
            logger.exception("Scraping failed for %s", school)
            print(f"Failed to scrape {school}: {error}")


if __name__ == "__main__":
    main()
