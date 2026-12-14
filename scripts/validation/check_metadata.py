
"""Validate metadata parsing across agricultural datasets."""

from pathlib import Path

from scripts.etl.csv_parser import parse_medas_csv
from scripts.etl.metadata_parser import parse_metadata

PROJECT_ROOT = Path(__file__).resolve().parents[2]

AGRICULTURE_DIR = (
    PROJECT_ROOT / "data" / "raw" / "agriculture"
)


def main() -> None:
    files = sorted(AGRICULTURE_DIR.rglob("*.csv"))

    total_rows = 0
    errors = []
    indicators = set()
    units = set()

    print("\nAGRO METRIC — METADATA VALIDATION")
    print("=" * 60)

    for file_path in files:
        file_errors = 0

        try:
            data = parse_medas_csv(file_path)
        except ValueError as exc:
            errors.append(f"{file_path.name}: {exc}")
            print(f"[FAIL] {file_path.name}: {exc}")
            continue

        for row in data.itertuples(index=False):
            total_rows += 1

            try:
                metadata = parse_metadata(
                    row.dataset_name,
                    row.breakdown,
                )

                indicators.add(metadata.indicator_code)
                units.add(metadata.unit)

            except ValueError as exc:
                file_errors += 1
                errors.append(f"{file_path.name}: {exc}")

        status = "PASS" if file_errors == 0 else "FAIL"

        print(
            f"[{status}] {file_path.name} | "
            f"Rows: {len(data)} | Errors: {file_errors}"
        )

    print("=" * 60)
    print(f"Total CSV files: {len(files)}")
    print(f"Total rows checked: {total_rows}")
    print(f"Total errors: {len(errors)}")

    print("\nINDICATORS:")
    for indicator in sorted(indicators):
        print(f"  - {indicator}")

    print("\nUNITS:")
    for unit in sorted(units):
        print(f"  - {unit}")

    if len(files) != 24 or total_rows == 0:
        print("\n[FAIL] Unexpected dataset inventory.")
        raise SystemExit(1)

    if errors:
        print("\nERROR DETAILS:")

        for error in sorted(set(errors))[:30]:
            print(f"  - {error}")

        raise SystemExit(1)


if __name__ == "__main__":
    main()
