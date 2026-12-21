from typing import Literal

from fastapi import APIRouter, Request

from backend.app.repositories.metadata import (
    fetch_categories,
    fetch_crops,
    fetch_indicators,
    fetch_provinces,
    fetch_years,
)
from backend.app.schemas.metadata import (
    CategoryResponse,
    CropResponse,
    IndicatorResponse,
    ProvinceResponse,
)

router = APIRouter(
    prefix="/api/v1/metadata",
    tags=["Metadata"],
)


@router.get(
    "/provinces",
    response_model=list[ProvinceResponse],
    summary="List all provinces",
    responses={
        503: {
            "description": "Database unavailable",
        }
    },
)
def get_provinces(
    request: Request,
) -> list[ProvinceResponse]:
    """Return province metadata ordered by province code."""

    return fetch_provinces(request.app.state.db_pool)


@router.get(
    "/crops",
    response_model=list[CropResponse],
    summary="List agricultural crops",
    responses={
        503: {
            "description": "Database unavailable",
        }
    },
)
def get_crops(
    request: Request,
    category: Literal[
        "cereals",
        "fruits",
        "vegetables",
    ]
    | None = None,
) -> list[CropResponse]:
    """Return crops with optional category filtering."""

    return fetch_crops(
        request.app.state.db_pool,
        category,
    )


@router.get(
    "/categories",
    response_model=list[CategoryResponse],
    summary="List crop categories",
    responses={503: {"description": "Database unavailable"}},
)
def get_categories(
    request: Request,
) -> list[CategoryResponse]:
    """Return agricultural crop categories."""

    return fetch_categories(request.app.state.db_pool)


@router.get(
    "/indicators",
    response_model=list[IndicatorResponse],
    summary="List agricultural indicators",
    responses={503: {"description": "Database unavailable"}},
)
def get_indicators(
    request: Request,
) -> list[IndicatorResponse]:
    """Return agricultural indicators and their units."""

    return fetch_indicators(request.app.state.db_pool)


@router.get(
    "/years",
    response_model=list[int],
    summary="List available years",
    responses={503: {"description": "Database unavailable"}},
)
def get_years(request: Request) -> list[int]:
    """Return available agricultural observation years."""

    return fetch_years(request.app.state.db_pool)
