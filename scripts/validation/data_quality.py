
"""Generate data quality reports for agricultural datasets."""

import json
from collections import Counter
from datetime import UTC, datetime
from pathlib import Path

from scripts.etl.normalizer import normalize_dataset
from scripts.etl.value_parser import ValueStatus, parse_value

PROJECT_ROOT = Path(__file__).resolve().parents[2]

AGRICULTURE_DIR = PROJECT_ROOT / "data" / "raw" / "agriculture"
REPORT_DIR = PROJECT_ROOT / "data" / "processed" / "reports"

EXPECTED_FILE_COUNT = 24
EXPECTED_CELL_COUNT = 624753


def summarize_counts(counts: Counter) -> dict:
    """Calculate observation counts and coverage metrics."""

    total = sum(counts.values())

    reported = counts[ValueStatus.REPORTED]
    zero = counts[ValueStatus.ZERO]
    missing = counts[ValueStatus.MISSING]
    invalid = counts[ValueStatus.INVALID]
    negative = counts[ValueStatus.NEGATIVE]

    valid = reported + zero

    coverage = (
        round(valid / total * 100, 2)
        if total
        else 0.0
    )

    return {
        "total_cells": total,
        "reported_positive": reported,
        "explicit_zero": zero,
        "missing": missing,
        "invalid": invalid,
        "negative": negative,
        "valid_numeric": valid,
        "coverage_percent": coverage,
    }


def profile_dataset(file_path: Path) -> dict:
    """Analyze the quality of an individual CSV dataset."""

    data = normalize_dataset(file_path)

    counts = Counter()
    yearly_counts = {}
    indicator_counts = {}
    error_samples = []

    for row in data.itertuples(index=False):
        parsed = parse_value(row.raw_value)

        counts[parsed.status] += 1

        if row.year not in yearly_counts:
            yearly_counts[row.year] = Counter()

        yearly_counts[row.year][parsed.status] += 1

        if row.indicator_code not in indicator_counts:
            indicator_counts[row.indicator_code] = Counter()

        indicator_counts[row.indicator_code][parsed.status] += 1

        if parsed.error and len(error_samples) < 20:
            error_samples.append({
                "province_code": row.province_code,
                "year": int(row.year),
                "indicator": row.indicator_code,
                "crop_code": row.crop_code,
                "raw_value": row.raw_value,
                "error": parsed.error,
            })

    summary = summarize_counts(counts)

    crop_codes = sorted(
        data["crop_code"].dropna().unique().tolist()
    )

    return {
        "filename": file_path.name,
        "category": file_path.parent.name,
        "source_path": file_path.relative_to(
            PROJECT_ROOT
        ).as_posix(),
        "province_count": int(
            data["province_code"].nunique()
        ),
        "years": sorted(
            int(year) for year in data["year"].unique()
        ),
        "unique_crop_count": len(crop_codes),
        "crop_codes": crop_codes,
        "summary": summary,
        "by_year": {
            str(year): summarize_counts(year_counts)
            for year, year_counts
            in sorted(yearly_counts.items())
        },
        "by_indicator": {
            indicator: summarize_counts(values)
            for indicator, values
            in sorted(indicator_counts.items())
        },
        "error_samples": error_samples,
    }


def main() -> None:
    """Profile the agricultural archive and save a JSON report."""

    files = sorted(AGRICULTURE_DIR.rglob("*.csv"))

    reports = []
    global_counts = Counter()
    category_counts = {}
    category_crops = {}

    print("\nAGRO METRIC — DATA QUALITY ENGINE")
    print("=" * 75)

    for file_path in files:
        report = profile_dataset(file_path)
        reports.append(report)

        summary = report["summary"]
        category = report["category"]

        file_counts = Counter({
            ValueStatus.REPORTED: summary["reported_positive"],
            ValueStatus.ZERO: summary["explicit_zero"],
            ValueStatus.MISSING: summary["missing"],
            ValueStatus.INVALID: summary["invalid"],
            ValueStatus.NEGATIVE: summary["negative"],
        })

        global_counts.update(file_counts)

        if category not in category_counts:
            category_counts[category] = Counter()

        category_counts[category].update(file_counts)

        if category not in category_crops:
            category_crops[category] = set()

        category_crops[category].update(
            report["crop_codes"]
        )

        status = (
            "PASS"
            if summary["invalid"] == 0
            and summary["negative"] == 0
            else "FAIL"
        )

        print(
            f"[{status}] {file_path.name} | "
            f"Cells: {summary['total_cells']} | "
            f"Coverage: {summary['coverage_percent']:.2f}%"
        )

    global_summary = summarize_counts(global_counts)

    inventory_valid = len(files) == EXPECTED_FILE_COUNT

    cell_count_valid = (
        global_summary["total_cells"] == EXPECTED_CELL_COUNT
    )

    numeric_valid = (
        global_summary["invalid"] == 0
        and global_summary["negative"] == 0
    )

    validation_passed = (
        inventory_valid
        and cell_count_valid
        and numeric_valid
    )

    report = {
        "project": "Agro Metric",
        "report_type": "agricultural_data_quality",
        "schema_version": "1.0.0",
        "generated_at": datetime.now(UTC).isoformat(),
        "total_files": len(files),
        "summary": global_summary,
        "validation": {
            "inventory_valid": inventory_valid,
            "cell_count_valid": cell_count_valid,
            "numeric_valid": numeric_valid,
            "passed": validation_passed,
        },
        "categories": {
            category: {
                **summarize_counts(counts),
                "unique_crop_count": len(
                    category_crops[category]
                ),
            }
            for category, counts
            in sorted(category_counts.items())
        },
        "datasets": reports,
    }

    REPORT_DIR.mkdir(parents=True, exist_ok=True)

    report_path = REPORT_DIR / "data_quality_report.json"

    report_path.write_text(
        json.dumps(
            report,
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    print("\n" + "=" * 75)
    print("GLOBAL DATA QUALITY SUMMARY")
    print("=" * 75)

    for key, value in global_summary.items():
        print(f"{key}: {value}")

    print("\nCATEGORY SUMMARY")
    print("=" * 75)

    for category, values in report["categories"].items():
        print(f"\n{category.upper()}")

        for key, value in values.items():
            print(f"  {key}: {value}")

    print("\nVALIDATION")

    for key, value in report["validation"].items():
        print(f"  {key}: {value}")

    print(f"\nReport: {report_path}")

    if not validation_passed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
