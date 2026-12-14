
from collections import Counter

from scripts.db.connection import get_connection
from scripts.etl.load_sources import (
    PROJECT_ROOT,
    calculate_sha256,
    discover_source_files,
)
from scripts.etl.normalizer import normalize_dataset

EXPECTED_OBSERVATIONS = 624_753

EXPECTED_CATEGORY_COUNTS = {
    "cereals": 267_948,
    "fruits": 262_035,
    "vegetables": 89_910,
    "land": 4_860,
}


def validate_load_readiness() -> None:
    """Validate source and database compatibility before loading."""

    errors: list[str] = []
    category_counts: Counter[str] = Counter()

    with get_connection() as conn, conn.cursor() as cursor:
        cursor.execute(
            "SELECT province_code FROM provinces"
        )

        province_codes = {
            row[0] for row in cursor.fetchall()
        }

        cursor.execute(
            """
            SELECT c.crop_code, cc.category_code
            FROM crops AS c
            JOIN crop_categories AS cc
                ON c.category_id = cc.category_id
            """
        )

        crops = dict(cursor.fetchall())

        cursor.execute(
            """
            SELECT
                i.indicator_code,
                u.unit_code,
                i.requires_crop
            FROM indicators AS i
            JOIN units AS u
                ON i.unit_id = u.unit_id
            """
        )

        indicators = {
            code: (unit, requires_crop)
            for code, unit, requires_crop
            in cursor.fetchall()
        }

        cursor.execute(
            "SELECT relative_path, sha256 FROM source_files"
        )

        registered_sources = set(cursor.fetchall())

        cursor.execute("SELECT COUNT(*) FROM observations")
        observation_count = cursor.fetchone()[0]

    if observation_count != 0:
        errors.append("Observations table is not empty")

    if len(province_codes) != 81:
        errors.append("Province count mismatch")

    if len(crops) != 235:
        errors.append("Crop count mismatch")

    if len(indicators) != 14:
        errors.append("Indicator count mismatch")

    for file_path, category, _ in discover_source_files():
        relative_path = file_path.relative_to(
            PROJECT_ROOT
        ).as_posix()

        fingerprint = calculate_sha256(file_path)

        if (relative_path, fingerprint) not in registered_sources:
            errors.append(
                f"Unregistered source version: {relative_path}"
            )

        if category == "geo":
            continue

        dataset = normalize_dataset(file_path)

        category_counts[category] += len(dataset)

        unknown_provinces = (
            set(dataset["province_code"]) - province_codes
        )

        if unknown_provinces:
            errors.append(
                f"{file_path.name}: unknown province codes"
            )

        metadata = dataset[
            ["crop_code", "indicator_code", "unit"]
        ].drop_duplicates()

        for crop_code, indicator_code, unit in metadata.itertuples(
            index=False,
            name=None,
        ):
            has_crop = isinstance(crop_code, str) and bool(
                crop_code.strip()
            )

            if indicator_code not in indicators:
                errors.append(
                    f"Unknown indicator: {indicator_code}"
                )
                continue

            expected_unit, requires_crop = indicators[indicator_code]

            if unit != expected_unit:
                errors.append(
                    f"Unit mismatch: {indicator_code}"
                )

            if has_crop != requires_crop:
                errors.append(
                    f"Crop applicability mismatch: {indicator_code}"
                )

            if has_crop and crops.get(crop_code) != category:
                errors.append(
                    f"Crop identity mismatch: {crop_code}"
                )

        print(f"Checked: {file_path.name} | {len(dataset):,} rows")

    total = sum(category_counts.values())

    for category, expected in EXPECTED_CATEGORY_COUNTS.items():
        actual = category_counts[category]

        if actual != expected:
            errors.append(
                f"{category}: expected {expected}, found {actual}"
            )

    if total != EXPECTED_OBSERVATIONS:
        errors.append(
            f"Observation count mismatch: {total}"
        )

    print("\nLoad readiness summary")

    for category, count in category_counts.items():
        print(f"{category}: {count:,}")

    print(f"Total observations: {total:,}")

    if errors:
        for error in sorted(set(errors)):
            print(f"ERROR: {error}")

        raise SystemExit("Load readiness: FAILED")

    print("Load readiness: PASS")


if __name__ == "__main__":
    validate_load_readiness()
