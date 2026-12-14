
"""Raw dataset profiling for Agro Metric."""

import json
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
RAW_DATA_DIR = PROJECT_ROOT / "data" / "raw"
REPORT_DIR = PROJECT_ROOT / "data" / "processed" / "reports"

SUPPORTED_EXTENSIONS = {".csv", ".geojson"}

EXPECTED_FILE_COUNTS = {
    "agriculture/cereals": 10,
    "agriculture/fruits": 10,
    "agriculture/vegetables": 2,
    "agriculture/land": 2,
    "geo": 1,
}


def discover_datasets() -> list[Path]:
    """Discover supported raw dataset files."""

    return sorted(
        path
        for path in RAW_DATA_DIR.rglob("*")
        if path.is_file()
        and path.suffix.lower() in SUPPORTED_EXTENSIONS
    )


def build_inventory(files: list[Path]) -> list[dict]:
    """Build a structured inventory of raw files."""

    inventory = []

    for file in files:
        inventory.append(
            {
                "filename": file.name,
                "path": file.relative_to(PROJECT_ROOT).as_posix(),
                "category": file.parent.relative_to(
                    RAW_DATA_DIR
                ).as_posix(),
                "format": file.suffix.lower(),
                "size_bytes": file.stat().st_size,
            }
        )

    return inventory


def validate_inventory(inventory: list[dict]) -> list[dict]:
    """Compare actual file counts with expected counts."""

    results = []

    for category, expected in EXPECTED_FILE_COUNTS.items():
        actual = sum(
            item["category"] == category
            for item in inventory
        )

        results.append(
            {
                "category": category,
                "expected": expected,
                "actual": actual,
                "status": "PASS" if actual == expected else "FAIL",
            }
        )

    return results


def main() -> None:
    """Execute the initial dataset profiling workflow."""

    if not RAW_DATA_DIR.is_dir():
        raise FileNotFoundError(
            f"Raw data directory not found: {RAW_DATA_DIR}"
        )

    files = discover_datasets()
    inventory = build_inventory(files)
    validation = validate_inventory(inventory)

    report = {
        "project": "Agro Metric",
        "report_type": "raw_dataset_inventory",
        "schema_version": "1.0.0",
        "total_files": len(files),
        "total_size_bytes": sum(
            item["size_bytes"] for item in inventory
        ),
        "inventory": inventory,
        "validation": validation,
    }

    REPORT_DIR.mkdir(parents=True, exist_ok=True)

    report_path = REPORT_DIR / "dataset_inventory.json"

    report_path.write_text(
        json.dumps(report, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print("\nAGRO METRIC — DATASET INVENTORY")
    print("=" * 50)

    for result in validation:
        print(
            f"[{result['status']}] "
            f"{result['category']}: "
            f"{result['actual']}/{result['expected']}"
        )

    print("=" * 50)
    print(f"Total datasets: {len(files)}")
    print(f"Report: {report_path}")

    if any(item["status"] == "FAIL" for item in validation):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
