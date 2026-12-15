"""GeoJSON response models for spatial endpoints."""

from typing import Literal

from pydantic import BaseModel, Field


class MultiPolygonGeometry(BaseModel):
    type: Literal["MultiPolygon"] = "MultiPolygon"
    coordinates: list[list[list[list[float]]]]


class ProvinceProperties(BaseModel):
    province_code: str = Field(
        pattern=r"^(0[1-9]|[1-7][0-9]|8[01])$",
    )
    province_name: str


class ProvinceFeature(BaseModel):
    type: Literal["Feature"] = "Feature"
    geometry: MultiPolygonGeometry
    properties: ProvinceProperties


class ProvinceFeatureCollection(BaseModel):
    type: Literal["FeatureCollection"] = "FeatureCollection"
    features: list[ProvinceFeature]
