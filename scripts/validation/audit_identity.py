
"""Audit agricultural observation and crop identities."""

import json
from collections import Counter, defaultdict
from datetime import UTC, datetime
from pathlib import Path

from scripts.etl.normalizer import normalize_dataset

PROJECT_ROOT = Path(__file__).resolve().parents[2]

AGRICULTURE_DIR = (
    PROJECT_ROOT / "data" / "raw" / "agriculture"
)

REPORT_DIR = (
    PROJECT_ROOT / "data" / "processed" / "reports"
)

EXPECTED_OBSERVATIONS = 624753
EXPECTED_CROPS = 235


def main() -> None:
    """Validate identities before database schema implementation."""

    files = sorted(AGRICULTURE_DIR.rglob("*.csv"))

    observation_keys = set()
    duplicate_samples = []
    duplicate_count = 0

    crop_names = defaultdict(set)
    crop_categories = defaultdict(set)
    indicator_units = defaultdict(set)

    yearly_counts = Counter()

    total_observations = 0
    crop_observations = 0
    land_observations = 0

    print("\nAGRO METRIC — OBSERVATION IDENTITY AUDIT")
    print("=" * 65)

    for file_path in files:
        data = normalize_dataset(file_path)

        file_duplicates = 0

        for row in data.itertuples(index=False):
            total_observations += 1
            yearly_counts[int(row.year)] += 1

            indicator_units[row.indicator_code].add(
                row.unit
            )

            if row.crop_code is not None:
                crop_observations += 1

                crop_names[row.crop_code].add(
                    row.crop_name
                )

                crop_categories[row.crop_code].add(
                    file_path.parent.name
                )

            else:
                land_observations += 1

            key = (
                row.province_code,
                int(row.year),
                row.crop_code,
                row.indicator_code,
            )

            if key in observation_keys:
                duplicate_count += 1
                file_duplicates += 1

                if len(duplicate_samples) < 20:
                    duplicate_samples.append({
                        "province_code": row.province_code,
                        "year": int(row.year),
                        "crop_code": row.crop_code,
                        "indicator_code": row.indicator_code,
                        "source_file": file_path.name,
                    })

            observation_keys.add(key)

        status = "PASS" if file_duplicates == 0 else "FAIL"

        print(
            f"[{status}] {file_path.name} | "
            f"Observations: {len(data)} | "
            f"Duplicates: {file_duplicates}"
        )

    name_variations = {
        code: sorted(names)
        for code, names in crop_names.items()
        if len(names) > 1
    }

    category_overlaps = {
        code: sorted(categories)
        for code, categories in crop_categories.items()
        if len(categories) > 1
    }

    unit_conflicts = {
        indicator: sorted(units)
        for indicator, units in indicator_units.items()
        if len(units) > 1
    }

    validation = {
        "file_count_valid": len(files) == 24,
        "observation_count_valid": (
            total_observations == EXPECTED_OBSERVATIONS
        ),
        "unique_observations": duplicate_count == 0,
        "crop_count_valid": (
            len(crop_names) == EXPECTED_CROPS
        ),
        "category_consistency": not category_overlaps,
        "indicator_unit_consistency": not unit_conflicts,
        "year_coverage_valid": (
            set(yearly_counts) == set(range(2016, 2026))
        ),
    }

    report = {
        "project": "Agro Metric",
        "report_type": "observation_identity_audit",
        "schema_version": "1.0.0",
        "generated_at": datetime.now(UTC).isoformat(),
        "total_observations": total_observations,
        "unique_observation_keys": len(observation_keys),
        "duplicate_observations": duplicate_count,
        "crop_observations": crop_observations,
        "land_observations": land_observations,
        "unique_crop_codes": len(crop_names),
        "crop_name_variation_count": len(name_variations),
        "crop_name_variations": name_variations,
        "category_overlaps": category_overlaps,
        "indicator_unit_conflicts": unit_conflicts,
        "duplicate_samples": duplicate_samples,
        "yearly_counts": dict(sorted(yearly_counts.items())),
        "validation": validation,
        "passed": all(validation.values()),
    }

    REPORT_DIR.mkdir(parents=True, exist_ok=True)

    report_path = REPORT_DIR / "identity_audit.json"

    report_path.write_text(
        json.dumps(report, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print("\nIDENTITY AUDIT SUMMARY")
    print("=" * 65)

    print(f"Total observations: {total_observations}")
    print(f"Unique observation keys: {len(observation_keys)}")
    print(f"Duplicate observations: {duplicate_count}")
    print(f"Crop observations: {crop_observations}")
    print(f"Land observations: {land_observations}")
    print(f"Unique crop codes: {len(crop_names)}")
    print(f"Crop name variations: {len(name_variations)}")
    print(f"Category overlaps: {len(category_overlaps)}")
    print(f"Indicator unit conflicts: {len(unit_conflicts)}")

    print("\nCROP NAME VARIATIONS")

    for code, names in sorted(name_variations.items()):
        print(f"{code}: {names}")

    print("\nYEARLY OBSERVATION COUNTS")

    for year, count in sorted(yearly_counts.items()):
        print(f"{year}: {count}")

    print("\nVALIDATION")

    for key, value in validation.items():
        print(f"  {key}: {value}")

    print(f"\nValidation passed: {report['passed']}")
    print(f"Report: {report_path}")

    if not report["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
