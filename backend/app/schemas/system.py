
from typing import Literal

from pydantic import BaseModel


class ApiInfo(BaseModel):
    name: str
    version: str
    status: Literal["running"]


class HealthResponse(BaseModel):
    status: Literal["ok"]


class ReadinessResponse(BaseModel):
    status: Literal["ok", "unavailable"]
    database: Literal["connected", "disconnected"]
