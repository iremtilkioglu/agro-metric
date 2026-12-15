
from typing import Literal

from pydantic import BaseModel, Field


class AnalyticsOverviewResponse(BaseModel):
    province_count: int = Field(ge=0)
    crop_count: int = Field(ge=0)
    category_count: int = Field(ge=0)
    indicator_count: int = Field(ge=0)

    year_start: int | None = None
    year_end: int | None = None

    total_observations: int = Field(ge=0)
    reported_observations: int = Field(ge=0)
    zero_observations: int = Field(ge=0)
    missing_observations: int = Field(ge=0)
    valid_numeric_observations: int = Field(ge=0)

    coverage_percentage: float | None = Field(
        ge=0,
        le=100,
        description="Percentage of observations with numeric values",
    )

class LandTrendPoint(BaseModel):
    year: int = Field(ge=2016, le=2025)

    total_area_da: float | None = Field(ge=0)
    total_area_hectares: float | None = Field(ge=0)

    provinces_with_numeric_data: int = Field(ge=0, le=81)
    expected_province_count: int = Field(ge=1, le=81)

    coverage_percentage: float = Field(ge=0, le=100)
    is_complete_coverage: bool

    annual_change_pct: float | None


class LandTrendResponse(BaseModel):
    province_code: str | None = Field(
        default=None,
        pattern=r"^(0[1-9]|[1-7][0-9]|8[01])$",
    )

    province_name: str | None = None

    indicator_code: str = "total_agricultural_area"
    unit_code: str = "da"

    year_start: int = Field(ge=2016, le=2025)
    year_end: int = Field(ge=2016, le=2025)

    data: list[LandTrendPoint]


class ProductionTrendPoint(BaseModel):
    year: int = Field(ge=2016, le=2025)
    reported_production_tonnes: float | None = Field(ge=0)
    reported_count: int = Field(ge=0, le=81)
    zero_count: int = Field(ge=0, le=81)
    missing_count: int = Field(ge=0, le=81)
    absent_count: int = Field(ge=0, le=81)
    provinces_with_numeric_data: int = Field(ge=0, le=81)
    expected_province_count: int = Field(ge=1, le=81)
    coverage_percentage: float = Field(ge=0, le=100)
    is_complete_coverage: bool
    annual_change_pct: float | None


class ProductionTrendResponse(BaseModel):
    crop_code: str
    crop_name: str
    category_code: str
    province_code: str | None = Field(
        default=None,
        pattern=r"^(0[1-9]|[1-7][0-9]|8[01])$",
    )
    province_name: str | None = None
    indicator_code: str = "production"
    unit_code: str = "t"
    year_start: int = Field(ge=2016, le=2025)
    year_end: int = Field(ge=2016, le=2025)
    data: list[ProductionTrendPoint]


class ProvinceRankingItem(BaseModel):
    rank: int = Field(ge=1, le=81)

    province_code: str = Field(
        pattern=r"^(0[1-9]|[1-7][0-9]|8[01])$",
    )
    province_name: str

    production_tonnes: float = Field(ge=0)
    production_share_pct: float | None = Field(ge=0, le=100)

    value_status: Literal["REPORTED", "ZERO"]


class ProvinceRankingResponse(BaseModel):
    crop_code: str
    crop_name: str
    category_code: str

    year: int = Field(ge=2016, le=2025)

    indicator_code: str = "production"
    unit_code: str = "t"

    limit: int = Field(ge=1, le=81)
    returned_count: int = Field(ge=0, le=81)

    reported_production_tonnes: float | None = Field(ge=0)

    reported_count: int = Field(ge=0, le=81)
    zero_count: int = Field(ge=0, le=81)
    missing_count: int = Field(ge=0, le=81)
    absent_count: int = Field(ge=0, le=81)

    provinces_with_numeric_data: int = Field(ge=0, le=81)
    expected_province_count: int = Field(ge=1, le=81)

    coverage_percentage: float = Field(ge=0, le=100)
    is_complete_coverage: bool

    data: list[ProvinceRankingItem]


class ProductionMapItem(BaseModel):
    province_code: str = Field(
        pattern=r"^(0[1-9]|[1-7][0-9]|8[01])$",
    )
    province_name: str
    production_tonnes: float | None = Field(ge=0)
    production_share_pct: float | None = Field(ge=0, le=100)
    rank: int | None = Field(ge=1, le=81)
    value_status: Literal[
        "REPORTED",
        "ZERO",
        "MISSING",
        "ABSENT",
    ]


class ProductionMapResponse(BaseModel):
    crop_code: str
    crop_name: str
    category_code: str
    year: int = Field(ge=2016, le=2025)
    indicator_code: str = "production"
    unit_code: str = "t"
    returned_count: int = Field(ge=0, le=81)
    reported_production_tonnes: float | None = Field(ge=0)
    reported_count: int = Field(ge=0, le=81)
    zero_count: int = Field(ge=0, le=81)
    missing_count: int = Field(ge=0, le=81)
    absent_count: int = Field(ge=0, le=81)
    provinces_with_numeric_data: int = Field(ge=0, le=81)
    expected_province_count: int = Field(ge=1, le=81)
    coverage_percentage: float = Field(ge=0, le=100)
    is_complete_coverage: bool
    data: list[ProductionMapItem]
