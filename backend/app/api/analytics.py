
import logging
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, Request
from psycopg import OperationalError
from psycopg_pool import PoolTimeout

from backend.app.schemas.analytics import (
    AnalyticsOverviewResponse,
    LandTrendResponse,
    ProductionMapResponse,
    ProductionTrendResponse,
    ProvinceRankingResponse,
)
from backend.app.services.analytics import (
    CropNotFoundError,
    InvalidRankingLimitError,
    InvalidYearRangeError,
    ProvinceNotFoundError,
    get_land_trend,
    get_overview,
    get_production_map,
    get_production_trend,
    get_province_ranking,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/analytics",
    tags=["Analytics"],
)


@router.get(
    "/overview",
    response_model=AnalyticsOverviewResponse,
    summary="Get agricultural dataset overview",
    responses={
        503: {
            "description": "Database unavailable",
        }
    },
)
def get_analytics_overview(
    request: Request,
) -> AnalyticsOverviewResponse:
    """Return agricultural dataset statistics and numeric coverage."""

    try:
        return get_overview(request.app.state.db_pool)

    except (OperationalError, PoolTimeout) as error:
        logger.exception("Unable to fetch analytics overview")

        raise HTTPException(
            status_code=503,
            detail="Database unavailable",
        ) from error


@router.get(
    "/land-trend",
    response_model=LandTrendResponse,
    summary="Get agricultural land trend",
    responses={
        404: {
            "description": "Province not found",
        },
        422: {
            "description": "Invalid query parameters or year range",
        },
        503: {
            "description": "Database unavailable",
        },
    },
)
def get_analytics_land_trend(
    request: Request,
    year_start: Annotated[
        int,
        Query(
            ge=2016,
            le=2025,
            description="First year of the analysis",
        ),
    ] = 2016,
    year_end: Annotated[
        int,
        Query(
            ge=2016,
            le=2025,
            description="Last year of the analysis",
        ),
    ] = 2025,
    province_code: Annotated[
        str | None,
        Query(
            pattern=r"^(0[1-9]|[1-7][0-9]|8[01])$",
            description="Two-digit province code. Omit for national data.",
        ),
    ] = None,
) -> LandTrendResponse:
    """Return annual agricultural land statistics and data coverage."""

    try:
        return get_land_trend(
            pool=request.app.state.db_pool,
            year_start=year_start,
            year_end=year_end,
            province_code=province_code,
        )

    except InvalidYearRangeError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from error

    except ProvinceNotFoundError as error:
        raise HTTPException(
            status_code=404,
            detail=str(error),
        ) from error

    except (OperationalError, PoolTimeout) as error:
        logger.exception("Unable to fetch agricultural land trend")

        raise HTTPException(
            status_code=503,
            detail="Database unavailable",
        ) from error



@router.get(
    "/production-trend",
    response_model=ProductionTrendResponse,
    summary="Get annual crop production trends",
    responses={
        404: {"description": "Crop or province not found"},
        422: {"description": "Invalid request parameters"},
        503: {"description": "Database unavailable"},
    },
)
def get_analytics_production_trend(
    request: Request,
    crop_code: Annotated[
        str,
        Query(
            min_length=1,
            max_length=255,
            description="Unique agricultural crop code",
        ),
    ],
    year_start: Annotated[
        int,
        Query(ge=2016, le=2025),
    ] = 2016,
    year_end: Annotated[
        int,
        Query(ge=2016, le=2025),
    ] = 2025,
    province_code: Annotated[
        str | None,
        Query(pattern=r"^(0[1-9]|[1-7][0-9]|8[01])$"),
    ] = None,
) -> ProductionTrendResponse:
    """Return annual crop production and numeric data coverage."""

    try:
        return get_production_trend(
            pool=request.app.state.db_pool,
            crop_code=crop_code,
            year_start=year_start,
            year_end=year_end,
            province_code=province_code,
        )

    except InvalidYearRangeError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from error

    except (CropNotFoundError, ProvinceNotFoundError) as error:
        raise HTTPException(
            status_code=404,
            detail=str(error),
        ) from error

    except (OperationalError, PoolTimeout) as error:
        logger.exception("Unable to fetch production trend")

        raise HTTPException(
            status_code=503,
            detail="Database unavailable",
        ) from error


@router.get(
    "/province-ranking",
    response_model=ProvinceRankingResponse,
    summary="Get provincial crop production rankings",
    responses={
        404: {"description": "Crop not found"},
        422: {"description": "Invalid query parameters"},
        503: {"description": "Database unavailable"},
    },
)
def get_analytics_province_ranking(
    request: Request,
    crop_code: Annotated[
        str,
        Query(
            min_length=1,
            max_length=255,
            description="Unique agricultural crop code",
        ),
    ],
    year: Annotated[
        int,
        Query(ge=2016, le=2025),
    ] = 2025,
    limit: Annotated[
        int,
        Query(ge=1, le=81),
    ] = 10,
) -> ProvinceRankingResponse:
    """Return ranked provinces and national production coverage."""

    try:
        return get_province_ranking(
            pool=request.app.state.db_pool,
            crop_code=crop_code,
            year=year,
            limit=limit,
        )

    except (
        InvalidYearRangeError,
        InvalidRankingLimitError,
    ) as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

    except CropNotFoundError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        ) from exc

    except (OperationalError, PoolTimeout) as exc:
        logger.exception("Unable to fetch province ranking")

        raise HTTPException(
            status_code=503,
            detail="Database unavailable",
        ) from exc


@router.get(
    "/production-map",
    response_model=ProductionMapResponse,
    summary="Get provincial production data for maps",
    responses={
        404: {"description": "Crop not found"},
        422: {"description": "Invalid query parameters"},
        503: {"description": "Database unavailable"},
    },
)
def get_analytics_production_map(
    request: Request,
    crop_code: Annotated[
        str,
        Query(
            min_length=1,
            max_length=255,
            description="Unique agricultural crop code",
        ),
    ],
    year: Annotated[
        int,
        Query(ge=2016, le=2025),
    ] = 2025,
) -> ProductionMapResponse:
    """Return map-ready production data for registered provinces."""

    try:
        return get_production_map(
            pool=request.app.state.db_pool,
            crop_code=crop_code,
            year=year,
        )

    except InvalidYearRangeError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

    except CropNotFoundError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        ) from exc

    except (OperationalError, PoolTimeout) as exc:
        logger.exception("Unable to fetch production map")

        raise HTTPException(
            status_code=503,
            detail="Database unavailable",
        ) from exc
