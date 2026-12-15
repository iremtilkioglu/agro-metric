
import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response, status
from psycopg import Error
from psycopg_pool import PoolTimeout

from backend.app.api.analytics import router as analytics_router
from backend.app.api.metadata import router as metadata_router
from backend.app.api.spatial import router as spatial_router
from backend.app.core.database import create_pool
from backend.app.schemas.system import (
    ApiInfo,
    HealthResponse,
    ReadinessResponse,
)

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Manage application database resources."""

    pool = create_pool()

    try:
        pool.open(wait=True, timeout=10)
        app.state.db_pool = pool

        yield

    finally:
        pool.close()


app = FastAPI(
    title="Agro Metric API",
    description=(
        "Agricultural analytics and geospatial intelligence "
        "platform for Türkiye."
    ),
    version="1.0.0",
    lifespan=lifespan,
)
app.include_router(metadata_router)
app.include_router(analytics_router)
app.include_router(spatial_router)


@app.get(
    "/",
    tags=["System"],
    response_model=ApiInfo,
)
def root() -> ApiInfo:
    """Return basic API information."""

    return ApiInfo(
        name="Agro Metric API",
        version="1.0.0",
        status="running",
    )


@app.get(
    "/api/v1/health",
    tags=["System"],
    response_model=HealthResponse,
)
def health_check() -> HealthResponse:
    """Check whether the API process is available."""

    return HealthResponse(status="ok")


@app.get(
    "/api/v1/ready",
    tags=["System"],
    response_model=ReadinessResponse,
    responses={
        503: {
            "model": ReadinessResponse,
            "description": "Database unavailable",
        }
    },
)
def readiness_check(
    request: Request,
    response: Response,
) -> ReadinessResponse:
    """Check whether the database accepts queries."""

    try:
        with request.app.state.db_pool.connection() as conn:
            conn.execute("SELECT 1").fetchone()

    except (Error, PoolTimeout):
        logger.warning("Database readiness check failed")

        response.status_code = (
            status.HTTP_503_SERVICE_UNAVAILABLE
        )

        return ReadinessResponse(
            status="unavailable",
            database="disconnected",
        )

    return ReadinessResponse(
        status="ok",
        database="connected",
    )
