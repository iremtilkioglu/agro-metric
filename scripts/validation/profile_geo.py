
"""Inspect the structure of the province boundary dataset."""

import json
from collections import Counter
from pathlib import Path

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


def main() -> None:
    """Inspect GeoJSON features and geometry validity."""

    with GEO_FILE.open(encoding="utf-8-sig") as file:
        geo_data = json.load(file)

    if geo_data.get("type") != "FeatureCollection":
        raise ValueError("Expected a GeoJSON FeatureCollection")

    features = geo_data["features"]

    if not features:
        raise ValueError("No geographic features found")

    geometry_types = Counter()
    invalid_geometries = []
    empty_geometries = []

    print("\nAGRO METRIC — GEOJSON PROFILING")
    print("=" * 65)

    print(f"File: {GEO_FILE.name}")
    print(f"Root type: {geo_data['type']}")
    print(f"Root keys: {list(geo_data.keys())}")
    print(f"Feature count: {len(features)}")
    print(f"CRS metadata: {geo_data.get('crs')}")

    print("\nFIRST FEATURE PROPERTIES")
    print("=" * 65)

    print(
        json.dumps(
            features[0]["properties"],
            ensure_ascii=False,
            indent=2,
        )
    )

    for index, feature in enumerate(features):
        properties = feature["properties"]

        if feature.get("geometry") is None:
            empty_geometries.append({
                "feature_index": index,
                "properties": properties,
            })
            continue

        geometry = shape(feature["geometry"])

        geometry_types[geometry.geom_type] += 1

        if geometry.is_empty:
            empty_geometries.append({
                "feature_index": index,
                "properties": properties,
            })

        if not geometry.is_valid:
            invalid_geometries.append({
                "feature_index": index,
                "properties": properties,
                "reason": explain_validity(geometry),
            })

    print("\nGEOMETRY TYPES")
    print("=" * 65)

    for geometry_type, count in geometry_types.items():
        print(f"{geometry_type}: {count}")

    print("\nGEOMETRY VALIDITY")
    print("=" * 65)

    print(f"Invalid geometries: {len(invalid_geometries)}")
    print(f"Empty geometries: {len(empty_geometries)}")

    if invalid_geometries:
        print("\nINVALID GEOMETRY DETAILS")

        for item in invalid_geometries:
            print(
                json.dumps(
                    item,
                    ensure_ascii=False,
                    indent=2,
                )
            )

    if empty_geometries:
        print("\nEMPTY GEOMETRY DETAILS")

        for item in empty_geometries:
            print(
                json.dumps(
                    item,
                    ensure_ascii=False,
                    indent=2,
                )
            )


if __name__ == "__main__":
    main()
