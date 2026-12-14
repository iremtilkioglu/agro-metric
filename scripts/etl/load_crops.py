
from scripts.db.connection import get_connection
from scripts.etl.load_sources import discover_source_files
from scripts.etl.normalizer import normalize_dataset

EXPECTED_CROP_COUNTS = {
    "cereals": 96,
    "fruits": 81,
    "vegetables": 58,
}


def collect_crops() -> dict[str, tuple[str, str]]:
    """Extract unique crop identities from agricultural datasets."""

    crops = {}

    for file_path, category, _ in discover_source_files():
        if category not in EXPECTED_CROP_COUNTS:
            continue

        dataset = normalize_dataset(file_path)

        unique_crops = (
            dataset[["crop_code", "crop_name"]]
            .drop_duplicates()
        )

        for crop_code, crop_name in unique_crops.itertuples(
            index=False,
            name=None,
        ):
            if not isinstance(crop_code, str) or not crop_code.strip():
                raise ValueError(f"Invalid crop code: {file_path.name}")

            if not isinstance(crop_name, str) or not crop_name.strip():
                raise ValueError(f"Invalid crop name: {crop_code}")

            crop_identity = (crop_name, category)

            if crop_code in crops and crops[crop_code] != crop_identity:
                raise ValueError(
                    f"Conflicting crop identity: {crop_code}"
                )

            crops[crop_code] = crop_identity

        print(f"Processed: {file_path.name}")

    for category, expected_count in EXPECTED_CROP_COUNTS.items():
        actual_count = sum(
            1
            for _, crop_category in crops.values()
            if crop_category == category
        )

        if actual_count != expected_count:
            raise ValueError(
                f"{category}: expected {expected_count} crops, "
                f"found {actual_count}"
            )

    return crops


def load_crops() -> None:
    """Load validated crop reference data into PostgreSQL."""

    crops = collect_crops()
    inserted_count = 0

    with get_connection() as conn, conn.cursor() as cursor:
        cursor.execute(
            "SELECT category_code, category_id FROM crop_categories"
        )

        category_ids = dict(cursor.fetchall())

        for crop_code, (crop_name, category) in sorted(crops.items()):
            cursor.execute(
                """
                INSERT INTO crops (
                    crop_code,
                    crop_name,
                    category_id
                )
                VALUES (%s, %s, %s)
                ON CONFLICT (crop_code) DO NOTHING
                """,
                (
                    crop_code,
                    crop_name,
                    category_ids[category],
                ),
            )

            inserted_count += cursor.rowcount

            cursor.execute(
                """
                SELECT crop_name, category_id
                FROM crops
                WHERE crop_code = %s
                """,
                (crop_code,),
            )

            existing = cursor.fetchone()

            if existing != (crop_name, category_ids[category]):
                raise ValueError(
                    f"Database crop identity conflict: {crop_code}"
                )

    print("\nCrop registration completed.")
    print(f"Unique crops: {len(crops)}")
    print(f"Inserted records: {inserted_count}")
    print(f"Existing records: {len(crops) - inserted_count}")


if __name__ == "__main__":
    load_crops()
