
"""Inspect and repair invalid polygonal geometries."""

import json
from pathlib import Path

from shapely import make_valid
from shapely.geometry import shape
from shapely.validation import explain_validity

PROJECT_ROOT = Path(__file__).resolve().parents[2]

GEO_FILE = (
    PROJECT_ROOT
    / "data"
    / "raw"
    / "geo"
    / "turkiye-il-sinirlari_wgs84.geojson"
)


def describe_geometry(geometry) -> dict:
    """Describe the structure and validity of a geometry."""

    components = (
        list(geometry.geoms)
        if hasattr(geometry, "geoms")
        else [geometry]
    )

    return {
        "geometry_type": geometry.geom_type,
        "is_valid": bool(geometry.is_valid),
        "is_empty": bool(geometry.is_empty),
        "validity_reason": explain_validity(geometry),
        "component_count": len(components),
        "component_types": [
            component.geom_type
            for component in components
        ],
        "coordinate_area": geometry.area,
        "bounds": list(geometry.bounds),
    }


def main() -> None:
    """Evaluate repairs without modifying the source file."""

    with GEO_FILE.open(encoding="utf-8-sig") as file:
        geo_data = json.load(file)

    print("\nAGRO METRIC — GEOMETRY REPAIR EXPERIMENT")
    print("=" * 65)

    repair_count = 0

    for feature in geo_data["features"]:
        geometry = shape(feature["geometry"])

        if geometry.is_valid:
            continue

        repair_count += 1

        province_code = feature["properties"]["il_kodu"]
        province_name = feature["properties"]["il_adi"]

        print(f"\nProvince: {province_name} ({province_code})")

        original = describe_geometry(geometry)

        repaired_geometry = make_valid(geometry)
        repaired = describe_geometry(repaired_geometry)

        print("\nBEFORE REPAIR")
        print(json.dumps(
            original,
            ensure_ascii=False,
            indent=2,
        ))

        print("\nAFTER REPAIR")
        print(json.dumps(
            repaired,
            ensure_ascii=False,
            indent=2,
        ))

        print("\nREPAIR COMPARISON")

        area_difference = (
            repaired_geometry.area - geometry.area
        )

        print(f"Coordinate area difference: {area_difference}")
        print(
            "Bounds unchanged: "
            f"{geometry.bounds == repaired_geometry.bounds}"
        )
        print(
            "Geometry type unchanged: "
            f"{geometry.geom_type == repaired_geometry.geom_type}"
        )

    print(f"\nRepair candidates: {repair_count}")
    print("Source file modified: False")


if __name__ == "__main__":
    main()
