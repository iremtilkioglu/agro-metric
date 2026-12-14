
from pydantic import BaseModel, Field


class ProvinceResponse(BaseModel):
    province_code: str = Field(
        pattern=r"^(0[1-9]|[1-7][0-9]|8[01])$",
        description="Two-digit province code",
        examples=["35"],
    )

    province_name: str = Field(
        description="Province name",
        examples=["İzmir"],
    )


class CropResponse(BaseModel):
    crop_code: str
    crop_name: str
    category_code: str
    category_name: str


class CategoryResponse(BaseModel):
    category_code: str
    category_name: str


class IndicatorResponse(BaseModel):
    indicator_code: str
    indicator_name: str
    unit_code: str
    unit_name: str
    requires_crop: bool
