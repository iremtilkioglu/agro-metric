"""HTTP endpoints for spatial data."""

import logging

from fastapi import APIRouter, HTTPException, Request
from psycopg import OperationalError
from psycopg_pool import PoolTimeout

from backend.app.schemas.spatial import (
    ProvinceFeatureCollection,
)
from backend.app.services.spatial import (
    get_province_geometries,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/spatial",
    tags=["Spatial"],
)


@router.get(
    "/provinces",
    response_model=ProvinceFeatureCollection,
    summary="Get province boundaries as GeoJSON",
    responses={
        503: {"description": "Database unavailable"},
    },
)
def get_spatial_provinces(
    request: Request,
) -> ProvinceFeatureCollection:
    """Return administrative province boundaries."""

    try:
        return get_province_geometries(
            pool=request.app.state.db_pool,
        )

    except (OperationalError, PoolTimeout) as exc:
        logger.exception("Unable to fetch province geometries")

        raise HTTPException(
            status_code=503,
            detail="Database unavailable",
        ) from exc
