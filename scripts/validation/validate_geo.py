
"""Validate province boundaries and geographic identifiers."""

import json
from collections import Counter
from datetime import UTC, datetime
from pathlib import Path

from shapely.geometry import shape
from shapely.validation import explain_validity

from scripts.etl.csv_parser import parse_medas_csv

PROJECT_ROOT = Path(__file__).resolve().parents[2]

GEO_FILE = (
    PROJECT_ROOT
    / "data"
    / "raw"
    / "geo"
    / "turkiye-il-sinirlari_wgs84.geojson"
)

REFERENCE_CSV = (
    PROJECT_ROOT
    / "data"
    / "raw"
    / "agriculture"
    / "cereals"
    / "tahillar_2025.csv"
)

REPORT_DIR = PROJECT_ROOT / "data" / "processed" / "reports"

EXPECTED_CODES = {
    f"{number:02d}"
    for number in range(1, 82)
}

ALLOWED_GEOMETRIES = {
    "Polygon",
    "MultiPolygon",
}


def main() -> None:
    """Validate geographic coverage and geometry quality."""

    with GEO_FILE.open(encoding="utf-8-sig") as file:
        geo_data = json.load(file)

    if geo_data.get("type") != "FeatureCollection":
        raise ValueError("Invalid GeoJSON root type")

    features = geo_data["features"]

    reference_data = parse_medas_csv(REFERENCE_CSV)

    statistical_codes = {
        column
        for column in reference_data.columns
        if column.isdigit() and len(column) == 2
    }

    province_codes = []
    geometry_types = Counter()
    invalid_geometries = []
    structural_issues = []

    for feature in features:
        properties = feature["properties"]

        province_code = str(
            properties["il_kodu"]
        ).strip().zfill(2)

        province_name = properties["il_adi"]

        province_codes.append(province_code)

        if feature.get("geometry") is None:
            structural_issues.append({
                "province_code": province_code,
                "issue": "Missing geometry",
            })
            continue

        geometry = shape(feature["geometry"])

        geometry_types[geometry.geom_type] += 1

        if geometry.geom_type not in ALLOWED_GEOMETRIES:
            structural_issues.append({
                "province_code": province_code,
                "issue": "Unsupported geometry type",
            })

        if geometry.is_empty:
            structural_issues.append({
                "province_code": province_code,
                "issue": "Empty geometry",
            })
            continue

        if not geometry.is_valid:
            invalid_geometries.append({
                "province_code": province_code,
                "province_name": province_name,
                "geometry_type": geometry.geom_type,
                "reason": explain_validity(geometry),
            })

        min_x, min_y, max_x, max_y = geometry.bounds

        # Broad geographic envelope for Türkiye.
        if not (
            25 <= min_x <= max_x <= 46
            and 35 <= min_y <= max_y <= 43
        ):
            structural_issues.append({
                "province_code": province_code,
                "issue": "Unexpected geographic bounds",
                "bounds": list(geometry.bounds),
            })

    geographic_codes = set(province_codes)

    duplicates = sorted(
        code
        for code, count
        in Counter(province_codes).items()
        if count > 1
    )

    missing_codes = sorted(
        EXPECTED_CODES - geographic_codes
    )

    unexpected_codes = sorted(
        geographic_codes - EXPECTED_CODES
    )

    matched_codes = sorted(
        geographic_codes & statistical_codes
    )

    unmatched_statistics = sorted(
        statistical_codes - geographic_codes
    )

    unmatched_geographies = sorted(
        geographic_codes - statistical_codes
    )

    coverage_passed = (
        len(features) == 81
        and not duplicates
        and not missing_codes
        and not unexpected_codes
    )

    integration_passed = (
        len(matched_codes) == 81
        and not unmatched_statistics
        and not unmatched_geographies
    )

    geometry_passed = (
        not invalid_geometries
        and not structural_issues
    )

    report = {
        "project": "Agro Metric",
        "report_type": "geographic_data_quality",
        "schema_version": "1.0.0",
        "generated_at": datetime.now(UTC).isoformat(),
        "source_file": GEO_FILE.name,
        "reference_csv": REFERENCE_CSV.name,
        "source_metadata": {
            "name": geo_data.get("name"),
            "source": geo_data.get("source"),
            "license": geo_data.get("license"),
            "attribution": geo_data.get("attribution"),
            "crs": geo_data.get("crs"),
        },
        "feature_count": len(features),
        "unique_province_count": len(geographic_codes),
        "geometry_types": dict(geometry_types),
        "duplicate_province_codes": duplicates,
        "missing_province_codes": missing_codes,
        "unexpected_province_codes": unexpected_codes,
        "matched_province_count": len(matched_codes),
        "unmatched_statistics": unmatched_statistics,
        "unmatched_geographies": unmatched_geographies,
        "invalid_geometry_count": len(invalid_geometries),
        "invalid_geometries": invalid_geometries,
        "structural_issues": structural_issues,
        "validation": {
            "province_coverage_passed": coverage_passed,
            "integration_passed": integration_passed,
            "geometry_passed": geometry_passed,
            "passed": (
                coverage_passed
                and integration_passed
                and geometry_passed
            ),
        },
    }

    REPORT_DIR.mkdir(parents=True, exist_ok=True)

    report_path = REPORT_DIR / "geo_quality_report.json"

    report_path.write_text(
        json.dumps(report, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print("\nAGRO METRIC — GEOGRAPHIC VALIDATION")
    print("=" * 65)

    print(f"Features: {len(features)}")
    print(f"Unique provinces: {len(geographic_codes)}")
    print(f"Duplicate codes: {duplicates}")
    print(f"Missing codes: {missing_codes}")
    print(f"Unexpected codes: {unexpected_codes}")

    print("\nSTATISTICAL DATA INTEGRATION")
    print(f"Matched provinces: {len(matched_codes)}/81")
    print(f"Unmatched statistics: {unmatched_statistics}")
    print(f"Unmatched geographies: {unmatched_geographies}")

    print("\nGEOMETRY QUALITY")
    print(f"Invalid geometries: {len(invalid_geometries)}")
    print(f"Structural issues: {len(structural_issues)}")

    print("\nVALIDATION")

    for key, value in report["validation"].items():
        print(f"  {key}: {value}")

    print("\nISSUE DETAILS")

    for issue in invalid_geometries + structural_issues:
        print(json.dumps(issue, ensure_ascii=False))

    print("\nSOURCE METADATA")
    print(json.dumps(
        report["source_metadata"],
        ensure_ascii=False,
        indent=2,
    ))

    print(f"\nReport: {report_path}")

    if not report["validation"]["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
