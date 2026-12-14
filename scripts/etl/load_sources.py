
import hashlib
import re
from pathlib import Path

from scripts.db.connection import get_connection

PROJECT_ROOT = Path(__file__).resolve().parents[2]
RAW_DIR = PROJECT_ROOT / "data" / "raw"

EXPECTED_COUNTS = {
    "cereals": 10,
    "fruits": 10,
    "vegetables": 2,
    "land": 2,
    "geo": 1,
}


def calculate_sha256(file_path: Path) -> str:
    """Calculate the SHA-256 fingerprint of a source file."""

    with file_path.open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def extract_period(filename: str) -> tuple[int | None, int | None]:
    """Extract the data period from a source filename."""

    years = [
        int(year)
        for year in re.findall(r"20\d{2}", filename)
    ]

    if not years:
        return None, None

    return min(years), max(years)


def discover_source_files() -> list[tuple[Path, str, str]]:
    """Discover and validate the expected source inventory."""

    files = []

    for category, expected_count in EXPECTED_COUNTS.items():
        if category == "geo":
            directory = RAW_DIR / "geo"
            extension = "geojson"
            source_code = "osm"
        else:
            directory = RAW_DIR / "agriculture" / category
            extension = "csv"
            source_code = "tuik"

        category_files = sorted(
            directory.glob(f"*.{extension}")
        )

        if len(category_files) != expected_count:
            raise ValueError(
                f"{category}: expected {expected_count} files, "
                f"found {len(category_files)}"
            )

        for file_path in category_files:
            files.append(
                (file_path, category, source_code)
            )

    return files


def load_sources() -> None:
    """Register source files with version fingerprints."""

    files = discover_source_files()
    inserted_count = 0

    with get_connection() as conn, conn.cursor() as cursor:
        cursor.execute(
            "SELECT source_code, source_id FROM data_sources"
        )

        source_ids = dict(cursor.fetchall())

        for file_path, category, source_code in files:
            period_start, period_end = extract_period(
                file_path.name
            )

            relative_path = file_path.relative_to(
                PROJECT_ROOT
            ).as_posix()

            cursor.execute(
                """
                    INSERT INTO source_files (
                        source_id,
                        filename,
                        relative_path,
                        file_format,
                        dataset_category,
                        sha256,
                        size_bytes,
                        period_start,
                        period_end
                    )
                    VALUES (
                        %s, %s, %s, %s, %s,
                        %s, %s, %s, %s
                    )
                    ON CONFLICT (
                        source_id,
                        relative_path,
                        sha256
                    )
                    DO NOTHING
                    """,
                (
                    source_ids[source_code],
                    file_path.name,
                    relative_path,
                    file_path.suffix.lstrip("."),
                    category,
                    calculate_sha256(file_path),
                    file_path.stat().st_size,
                    period_start,
                    period_end,
                ),
            )

            inserted_count += cursor.rowcount

            print(f"Processed: {file_path.name}")

    print("\nSource registration completed.")
    print(f"Discovered files: {len(files)}")
    print(f"Inserted records: {inserted_count}")
    print(f"Existing records: {len(files) - inserted_count}")


if __name__ == "__main__":
    load_sources()
