"""Repository functions for spatial data access."""

from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from backend.app.schemas.spatial import (
    ProvinceFeature,
    ProvinceFeatureCollection,
)


def fetch_province_geometries(
    pool: ConnectionPool,
) -> ProvinceFeatureCollection:
    """Fetch province boundaries as a GeoJSON FeatureCollection."""

    query = """
        SELECT
            province_code,
            province_name,
            geometry
        FROM vw_province_geometries
        ORDER BY province_code
    """

    with (
        pool.connection() as conn,
        conn.cursor(row_factory=dict_row) as cursor,
    ):
        cursor.execute(query)
        rows = cursor.fetchall()

    features = [
        ProvinceFeature.model_validate(
            {
                "type": "Feature",
                "geometry": row["geometry"],
                "properties": {
                    "province_code": row["province_code"],
                    "province_name": row["province_name"],
                },
            }
        )
        for row in rows
    ]

    return ProvinceFeatureCollection(
        features=features,
    )
