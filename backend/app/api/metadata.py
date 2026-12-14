
import logging
from typing import Literal

from fastapi import APIRouter, HTTPException, Request
from psycopg import Error
from psycopg_pool import PoolTimeout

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

logger = logging.getLogger(__name__)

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

    try:
        return fetch_provinces(request.app.state.db_pool)

    except (Error, PoolTimeout) as error:
        logger.exception("Unable to fetch provinces")

        raise HTTPException(
            status_code=503,
            detail="Database unavailable",
        ) from error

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
    ] | None = None,
) -> list[CropResponse]:
    """Return crops with optional category filtering."""

    try:
        return fetch_crops(
            request.app.state.db_pool,
            category,
        )

    except (Error, PoolTimeout) as error:
        logger.exception("Unable to fetch crops")

        raise HTTPException(
            status_code=503,
            detail="Database unavailable",
        ) from error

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

    try:
        return fetch_categories(request.app.state.db_pool)

    except (Error, PoolTimeout) as error:
        logger.exception("Unable to fetch categories")

        raise HTTPException(
            status_code=503,
            detail="Database unavailable",
        ) from error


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

    try:
        return fetch_indicators(request.app.state.db_pool)

    except (Error, PoolTimeout) as error:
        logger.exception("Unable to fetch indicators")

        raise HTTPException(
            status_code=503,
            detail="Database unavailable",
        ) from error


@router.get(
    "/years",
    response_model=list[int],
    summary="List available years",
    responses={503: {"description": "Database unavailable"}},
)
def get_years(request: Request) -> list[int]:
    """Return available agricultural observation years."""

    try:
        return fetch_years(request.app.state.db_pool)

    except (Error, PoolTimeout) as error:
        logger.exception("Unable to fetch years")

        raise HTTPException(
            status_code=503,
            detail="Database unavailable",
        ) from error
