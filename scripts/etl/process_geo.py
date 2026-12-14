
"""Process and validate province boundaries without altering raw data."""

import hashlib
import json
from datetime import UTC, datetime
from pathlib import Path

from shapely import make_valid
from shapely.geometry import mapping, shape
from shapely.validation import explain_validity

from scripts.etl.geometry_repair import describe_geometry

PROJECT_ROOT = Path(__file__).resolve().parents[2]

SOURCE_FILE = (
    PROJECT_ROOT
    / "data"
    / "raw"
    / "geo"
    / "turkiye-il-sinirlari_wgs84.geojson"
)

OUTPUT_DIR = PROJECT_ROOT / "data" / "processed" / "geo"
REPORT_DIR = PROJECT_ROOT / "data" / "processed" / "reports"

OUTPUT_FILE = OUTPUT_DIR / "provinces_wgs84.geojson"

ALLOWED_TYPES = {"Polygon", "MultiPolygon"}

EXPECTED_CODES = {
    f"{number:02d}"
    for number in range(1, 82)
}

MAX_RELATIVE_AREA_CHANGE = 0.000001


def calculate_checksum(file_path: Path) -> str:
    """Calculate the SHA-256 checksum of a file."""

    return hashlib.sha256(
        file_path.read_bytes()
    ).hexdigest()


def main() -> None:
    """Create a validated province boundary dataset."""

    source_checksum = calculate_checksum(SOURCE_FILE)

    with SOURCE_FILE.open(encoding="utf-8-sig") as file:
        geo_data = json.load(file)

    if geo_data.get("type") != "FeatureCollection":
        raise ValueError("Invalid GeoJSON collection")

    repairs = []
    province_codes = set()
    features = geo_data["features"]

    print("\nAGRO METRIC — GEOGRAPHIC ETL")
    print("=" * 65)

    for feature in features:
        properties = feature["properties"]

        province_code = str(
            properties["il_kodu"]
        ).strip().zfill(2)

        province_name = properties["il_adi"]

        if province_code in province_codes:
            raise ValueError(
                f"Duplicate province: {province_code}"
            )

        province_codes.add(province_code)

        geometry = shape(feature["geometry"])

        if geometry.is_empty:
            raise ValueError(
                f"Empty geometry: {province_name}"
            )

        if not geometry.is_valid:
            original = describe_geometry(geometry)

            repaired = make_valid(geometry)

            if repaired.is_empty or not repaired.is_valid:
                raise ValueError(
                    f"Unsuccessful repair: {province_name}"
                )

            if repaired.geom_type != geometry.geom_type:
                raise ValueError(
                    f"Geometry type changed: {province_name}"
                )

            repaired_description = describe_geometry(repaired)

            if (
                original["component_count"]
                != repaired_description["component_count"]
            ):
                raise ValueError(
                    f"Component count changed: {province_name}"
                )

            if repaired.bounds != geometry.bounds:
                raise ValueError(
                    f"Geometry bounds changed: {province_name}"
                )

            if geometry.area <= 0:
                raise ValueError(
                    f"Invalid original area: {province_name}"
                )

            area_difference = abs(
                repaired.area - geometry.area
            )

            relative_change = (
                area_difference / geometry.area
            )

            if relative_change > MAX_RELATIVE_AREA_CHANGE:
                raise ValueError(
                    f"Area change exceeds tolerance: "
                    f"{province_name}"
                )

            repairs.append({
                "province_code": province_code,
                "province_name": province_name,
                "method": "shapely.make_valid",
                "before": original,
                "after": repaired_description,
                "absolute_coordinate_area_change": area_difference,
                "relative_area_change": relative_change,
                "status": "REPAIRED",
            })

            feature["geometry"] = mapping(repaired)
            geometry = repaired

            print(
                f"[REPAIRED] {province_name} "
                f"({province_code})"
            )

        if (
            not geometry.is_valid
            or geometry.is_empty
            or geometry.geom_type not in ALLOWED_TYPES
        ):
            raise ValueError(
                f"Invalid final geometry: {province_name}"
            )

        min_x, min_y, max_x, max_y = geometry.bounds

        if not (
            25 <= min_x <= max_x <= 46
            and 35 <= min_y <= max_y <= 43
        ):
            raise ValueError(
                f"Unexpected bounds: {province_name}"
            )

    if province_codes != EXPECTED_CODES or len(features) != 81:
        raise ValueError("Incomplete province coverage")

    if calculate_checksum(SOURCE_FILE) != source_checksum:
        raise ValueError("Raw source file changed")

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    REPORT_DIR.mkdir(parents=True, exist_ok=True)

    geo_data["processing"] = {
        "project": "Agro Metric",
        "method": "geometry_validation_and_repair",
        "source_sha256": source_checksum,
        "repaired_feature_count": len(repairs),
    }

    OUTPUT_FILE.write_text(
        json.dumps(
            geo_data,
            ensure_ascii=False,
            separators=(",", ":"),
            allow_nan=False,
        ),
        encoding="utf-8",
    )

    # Read the saved output and validate it again.
    saved_data = json.loads(
        OUTPUT_FILE.read_text(encoding="utf-8")
    )

    invalid_output = []

    for feature in saved_data["features"]:
        geometry = shape(feature["geometry"])

        if (
            geometry.is_empty
            or not geometry.is_valid
            or geometry.geom_type not in ALLOWED_TYPES
        ):
            invalid_output.append({
                "province_code": feature["properties"]["il_kodu"],
                "reason": explain_validity(geometry),
            })

    if invalid_output:
        OUTPUT_FILE.unlink()
        raise ValueError(
            f"Invalid processed geometries: {invalid_output}"
        )

    report = {
        "project": "Agro Metric",
        "report_type": "geometry_repair",
        "schema_version": "1.0.0",
        "generated_at": datetime.now(UTC).isoformat(),
        "source_file": SOURCE_FILE.relative_to(
            PROJECT_ROOT
        ).as_posix(),
        "output_file": OUTPUT_FILE.relative_to(
            PROJECT_ROOT
        ).as_posix(),
        "source_sha256": source_checksum,
        "output_sha256": calculate_checksum(OUTPUT_FILE),
        "source_unchanged": (
            calculate_checksum(SOURCE_FILE)
            == source_checksum
        ),
        "feature_count": len(features),
        "valid_geometries": len(features),
        "invalid_geometries": len(invalid_output),
        "repaired_features": len(repairs),
        "relative_area_tolerance": MAX_RELATIVE_AREA_CHANGE,
        "license": geo_data.get("license"),
        "attribution": geo_data.get("attribution"),
        "repairs": repairs,
        "passed": True,
    }

    report_path = REPORT_DIR / "geometry_repair_report.json"

    report_path.write_text(
        json.dumps(report, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print("\nPROCESSING SUMMARY")
    print("=" * 65)
    print(f"Total provinces: {len(features)}")
    print(f"Valid geometries: {len(features)}")
    print(f"Invalid geometries: {len(invalid_output)}")
    print(f"Repaired features: {len(repairs)}")
    print(f"Source unchanged: {report['source_unchanged']}")
    print(f"Validation passed: {report['passed']}")

    print(f"\nOutput: {OUTPUT_FILE}")
    print(f"Report: {report_path}")


if __name__ == "__main__":
    main()
