"""Service functions for spatial data."""

from psycopg_pool import ConnectionPool

from backend.app.repositories.spatial import (
    fetch_province_geometries,
)
from backend.app.schemas.spatial import (
    ProvinceFeatureCollection,
)


def get_province_geometries(
    pool: ConnectionPool,
) -> ProvinceFeatureCollection:
    """Return province boundaries for mapping clients."""

    return fetch_province_geometries(pool)
