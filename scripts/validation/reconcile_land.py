
"""Reconcile agricultural land categories with reported totals."""

import json
from collections import defaultdict
from datetime import UTC, datetime
from decimal import Decimal
from pathlib import Path

from scripts.etl.normalizer import normalize_dataset
from scripts.etl.value_parser import ValueStatus, parse_value

PROJECT_ROOT = Path(__file__).resolve().parents[2]

LAND_DIR = PROJECT_ROOT / "data" / "raw" / "agriculture" / "land"
REPORT_DIR = PROJECT_ROOT / "data" / "processed" / "reports"

CATEGORY_FILE = LAND_DIR / "tarim_alani_2016_2025.csv"
TOTAL_FILE = LAND_DIR / "toplam_tarim_alani_2016_2025.csv"

EXPECTED_INDICATORS = {
    "field_crop_area",
    "fallow_area",
    "vegetable_area",
    "fruit_crop_area",
    "ornamental_area",
}

EXPECTED_GROUPS = {
    (f"{province:02d}", year)
    for province in range(1, 82)
    for year in range(2016, 2026)
}


def require_numeric(raw_value: str) -> Decimal:
    """Require a valid non-negative observation."""

    parsed = parse_value(raw_value)

    if (
        parsed.status not in {
            ValueStatus.REPORTED,
            ValueStatus.ZERO,
        }
        or parsed.value is None
    ):
        raise ValueError(
            f"Invalid land observation: {raw_value}"
        )

    return parsed.value


def main() -> None:
    category_data = normalize_dataset(CATEGORY_FILE)
    total_data = normalize_dataset(TOTAL_FILE)

    categories = defaultdict(dict)
    reported_totals = {}

    for row in category_data.itertuples(index=False):
        key = (row.province_code, int(row.year))

        if row.indicator_code not in EXPECTED_INDICATORS:
            raise ValueError(
                f"Unexpected indicator: {row.indicator_code}"
            )

        if row.indicator_code in categories[key]:
            raise ValueError(
                f"Duplicate category: {key}, "
                f"{row.indicator_code}"
            )

        categories[key][row.indicator_code] = (
            require_numeric(row.raw_value)
        )

    for row in total_data.itertuples(index=False):
        key = (row.province_code, int(row.year))

        if row.indicator_code != "total_agricultural_area":
            raise ValueError(
                f"Unexpected total indicator: {row.indicator_code}"
            )

        if key in reported_totals:
            raise ValueError(f"Duplicate total: {key}")

        reported_totals[key] = require_numeric(
            row.raw_value
        )

    if set(categories) != EXPECTED_GROUPS:
        raise ValueError("Invalid category coverage")

    if set(reported_totals) != EXPECTED_GROUPS:
        raise ValueError("Invalid total coverage")

    results = []
    mismatches = []
    annual_totals = defaultdict(lambda: Decimal(0))

    print("\nAGRO METRIC — LAND RECONCILIATION")
    print("=" * 60)

    for key in sorted(EXPECTED_GROUPS):
        province_code, year = key
        components = categories[key]

        if set(components) != EXPECTED_INDICATORS:
            raise ValueError(
                f"Missing land categories: {key}"
            )

        calculated = sum(
            components.values(),
            Decimal(0),
        )

        reported = reported_totals[key]
        difference = calculated - reported

        result = {
            "province_code": province_code,
            "year": year,
            "calculated_total": str(calculated),
            "reported_total": str(reported),
            "difference": str(difference),
            "status": "PASS" if difference == 0 else "FAIL",
        }

        results.append(result)
        annual_totals[year] += reported

        if difference != 0:
            mismatches.append(result)

    matched = len(results) - len(mismatches)

    max_difference = max(
        abs(Decimal(item["difference"]))
        for item in results
    )

    report = {
        "project": "Agro Metric",
        "report_type": "land_reconciliation",
        "schema_version": "1.0.0",
        "generated_at": datetime.now(UTC).isoformat(),
        "unit": "da",
        "expected_checks": len(EXPECTED_GROUPS),
        "total_checks": len(results),
        "matched": matched,
        "mismatched": len(mismatches),
        "max_absolute_difference": str(max_difference),
        "match_percent": round(
            matched / len(results) * 100, 2
        ),
        "passed": not mismatches,
        "annual_reported_totals": {
            str(year): str(value)
            for year, value in sorted(annual_totals.items())
        },
        "mismatches": mismatches,
        "results": results,
    }

    REPORT_DIR.mkdir(parents=True, exist_ok=True)

    report_path = REPORT_DIR / "land_reconciliation.json"

    report_path.write_text(
        json.dumps(report, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"Total checks: {len(results)}")
    print(f"Matched: {matched}")
    print(f"Mismatched: {len(mismatches)}")
    print(f"Maximum difference: {max_difference} da")
    print(f"Match rate: {report['match_percent']:.2f}%")

    print("\nANNUAL AGRICULTURAL LAND TOTALS")
    print("=" * 60)

    for year, value in sorted(annual_totals.items()):
        print(f"{year}: {value} da")

    print(f"\nReport: {report_path}")

    if mismatches:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
