"""HTTP endpoints for spatial data."""

from fastapi import APIRouter, Request

from backend.app.schemas.spatial import (
    ProvinceFeatureCollection,
)
from backend.app.services.spatial import (
    get_province_geometries,
)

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

    return get_province_geometries(
        pool=request.app.state.db_pool,
    )
