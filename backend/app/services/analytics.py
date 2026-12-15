
from psycopg_pool import ConnectionPool

from backend.app.repositories.analytics import (
    fetch_land_trend,
    fetch_overview,
    fetch_production_map,
    fetch_production_trend,
    fetch_province_ranking,
)
from backend.app.repositories.metadata import (
    fetch_crop_by_code,
    fetch_province_by_code,
)
from backend.app.schemas.analytics import (
    AnalyticsOverviewResponse,
    LandTrendResponse,
    ProductionMapResponse,
    ProductionTrendResponse,
    ProvinceRankingResponse,
)


class InvalidYearRangeError(ValueError):
    """Raised when the requested year range is invalid."""


class ProvinceNotFoundError(LookupError):
    """Raised when a requested province does not exist."""


def get_overview(
    pool: ConnectionPool,
) -> AnalyticsOverviewResponse:
    """Return agricultural dataset overview statistics."""

    return fetch_overview(pool)


def get_land_trend(
    pool: ConnectionPool,
    year_start: int,
    year_end: int,
    province_code: str | None = None,
) -> LandTrendResponse:
    """Return agricultural land trends for the requested scope."""

    if not 2016 <= year_start <= year_end <= 2025:
        raise InvalidYearRangeError(
            "Year range must be within 2016-2025, "
            "and year_start must not exceed year_end."
        )

    province_name = None

    if province_code is not None:
        province = fetch_province_by_code(
            pool,
            province_code,
        )

        if province is None:
            raise ProvinceNotFoundError(
                f"Province not found: {province_code}"
            )

        province_name = province.province_name

    data = fetch_land_trend(
        pool=pool,
        year_start=year_start,
        year_end=year_end,
        province_code=province_code,
    )

    return LandTrendResponse(
        province_code=province_code,
        province_name=province_name,
        year_start=year_start,
        year_end=year_end,
        data=data,
    )



class CropNotFoundError(LookupError):
    """Raised when a requested crop does not exist."""


def get_production_trend(
    pool: ConnectionPool,
    crop_code: str,
    year_start: int,
    year_end: int,
    province_code: str | None = None,
) -> ProductionTrendResponse:
    """Return validated annual crop production statistics."""

    if not 2016 <= year_start <= year_end <= 2025:
        raise InvalidYearRangeError(
            "Year range must be within 2016-2025, "
            "and year_start must not exceed year_end."
        )

    crop = fetch_crop_by_code(pool, crop_code)

    if crop is None:
        raise CropNotFoundError(
            f"Crop not found: {crop_code}"
        )

    province_name = None

    if province_code is not None:
        province = fetch_province_by_code(
            pool,
            province_code,
        )

        if province is None:
            raise ProvinceNotFoundError(
                f"Province not found: {province_code}"
            )

        province_name = province.province_name

    data = fetch_production_trend(
        pool=pool,
        crop_code=crop_code,
        year_start=year_start,
        year_end=year_end,
        province_code=province_code,
    )

    return ProductionTrendResponse(
        crop_code=crop.crop_code,
        crop_name=crop.crop_name,
        category_code=crop.category_code,
        province_code=province_code,
        province_name=province_name,
        year_start=year_start,
        year_end=year_end,
        data=data,
    )


class InvalidRankingLimitError(ValueError):
    """Raised when the ranking limit is outside the supported range."""


def get_province_ranking(
    pool: ConnectionPool,
    crop_code: str,
    year: int,
    limit: int = 10,
) -> ProvinceRankingResponse:
    """Return provincial production rankings for a selected crop."""

    if not 2016 <= year <= 2025:
        raise InvalidYearRangeError(
            "Year must be within 2016-2025."
        )

    if not 1 <= limit <= 81:
        raise InvalidRankingLimitError(
            "Ranking limit must be between 1 and 81."
        )

    crop = fetch_crop_by_code(pool, crop_code)

    if crop is None:
        raise CropNotFoundError(
            f"Crop not found: {crop_code}"
        )

    statistics, ranking = fetch_province_ranking(
        pool=pool,
        crop_code=crop_code,
        year=year,
        limit=limit,
    )

    return ProvinceRankingResponse(
        crop_code=crop.crop_code,
        crop_name=crop.crop_name,
        category_code=crop.category_code,
        year=year,
        limit=limit,
        returned_count=len(ranking),
        reported_production_tonnes=(
            statistics.reported_production_tonnes
        ),
        reported_count=statistics.reported_count,
        zero_count=statistics.zero_count,
        missing_count=statistics.missing_count,
        absent_count=statistics.absent_count,
        provinces_with_numeric_data=(
            statistics.provinces_with_numeric_data
        ),
        expected_province_count=(
            statistics.expected_province_count
        ),
        coverage_percentage=statistics.coverage_percentage,
        is_complete_coverage=statistics.is_complete_coverage,
        data=ranking,
    )


def get_production_map(
    pool: ConnectionPool,
    crop_code: str,
    year: int,
) -> ProductionMapResponse:
    """Return provincial production data for map visualization."""

    if not 2016 <= year <= 2025:
        raise InvalidYearRangeError(
            "Year must be within 2016-2025."
        )

    crop = fetch_crop_by_code(pool, crop_code)

    if crop is None:
        raise CropNotFoundError(
            f"Crop not found: {crop_code}"
        )

    statistics, map_items = fetch_production_map(
        pool=pool,
        crop_code=crop_code,
        year=year,
    )

    return ProductionMapResponse(
        crop_code=crop.crop_code,
        crop_name=crop.crop_name,
        category_code=crop.category_code,
        year=year,
        returned_count=len(map_items),
        reported_production_tonnes=(
            statistics.reported_production_tonnes
        ),
        reported_count=statistics.reported_count,
        zero_count=statistics.zero_count,
        missing_count=statistics.missing_count,
        absent_count=statistics.absent_count,
        provinces_with_numeric_data=(
            statistics.provinces_with_numeric_data
        ),
        expected_province_count=(
            statistics.expected_province_count
        ),
        coverage_percentage=statistics.coverage_percentage,
        is_complete_coverage=statistics.is_complete_coverage,
        data=map_items,
    )
