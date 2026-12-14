
import json
from pathlib import Path

from scripts.db.connection import get_connection

PROJECT_ROOT = Path(__file__).resolve().parents[2]

GEO_FILE = (
    PROJECT_ROOT
    / "data"
    / "processed"
    / "geo"
    / "provinces_wgs84.geojson"
)

EXPECTED_PROVINCE_CODES = {
    f"{code:02d}" for code in range(1, 82)
}


def read_provinces() -> list[dict]:
    """Read and validate processed province features."""

    with GEO_FILE.open(encoding="utf-8") as file:
        geojson = json.load(file)

    if geojson.get("type") != "FeatureCollection":
        raise ValueError("Invalid GeoJSON collection")

    features = geojson["features"]

    province_codes = [
        feature["properties"]["il_kodu"]
        for feature in features
    ]

    if len(features) != 81:
        raise ValueError("Expected exactly 81 provinces")

    if len(set(province_codes)) != 81:
        raise ValueError("Duplicate province codes detected")

    if set(province_codes) != EXPECTED_PROVINCE_CODES:
        raise ValueError("Province code coverage mismatch")

    for feature in features:
        geometry = feature["geometry"]

        if geometry["type"] not in ("Polygon", "MultiPolygon"):
            raise ValueError("Unsupported geometry type")

    return features


def load_provinces() -> None:
    """Load validated province geometries into PostGIS."""

    features = read_provinces()
    inserted_count = 0

    with get_connection() as conn, conn.cursor() as cursor:
        for feature in features:
            properties = feature["properties"]
            geometry = json.dumps(feature["geometry"])

            cursor.execute(
                """
                INSERT INTO provinces (
                    province_code,
                    province_name,
                    district_count,
                    source_area_km2,
                    center_lat,
                    center_lon,
                    nuts3,
                    wikidata_id,
                    osm_id,
                    geom
                )
                VALUES (
                    %s, %s, %s, %s, %s,
                    %s, %s, %s, %s,
                    ST_Multi(
                        ST_SetSRID(
                            ST_GeomFromGeoJSON(%s),
                            4326
                        )
                    )
                )
                ON CONFLICT (province_code) DO NOTHING
                """,
                (
                    properties["il_kodu"],
                    properties["il_adi"],
                    properties.get("ilce_sayisi"),
                    properties.get("alan_km2"),
                    properties.get("merkez_lat"),
                    properties.get("merkez_lon"),
                    properties.get("nuts3"),
                    properties.get("wikidata"),
                    properties.get("osm_id"),
                    geometry,
                ),
            )

            inserted_count += cursor.rowcount

            cursor.execute(
                """
                SELECT
                    province_name = %s
                    AND ST_Equals(
                        geom,
                        ST_Multi(
                            ST_SetSRID(
                                ST_GeomFromGeoJSON(%s),
                                4326
                            )
                        )
                    )
                FROM provinces
                WHERE province_code = %s
                """,
                (
                    properties["il_adi"],
                    geometry,
                    properties["il_kodu"],
                ),
            )

            result = cursor.fetchone()

            if result is None or result[0] is not True:
                raise ValueError(
                    f"Province identity conflict: "
                    f"{properties['il_kodu']}"
                )

            print(
                f"Processed: {properties['il_kodu']} "
                f"- {properties['il_adi']}"
            )

    print("\nProvince registration completed.")
    print(f"Total provinces: {len(features)}")
    print(f"Inserted records: {inserted_count}")
    print(f"Existing records: {len(features) - inserted_count}")


if __name__ == "__main__":
    load_provinces()
