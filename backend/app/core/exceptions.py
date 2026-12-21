"""Centralized database availability error handling."""

import logging

from fastapi import Request
from fastapi.responses import JSONResponse
from psycopg import OperationalError

logger = logging.getLogger(__name__)


async def database_unavailable_handler(
    request: Request,
    exc: OperationalError,
) -> JSONResponse:
    """Return a safe response for database operational failures."""

    logger.warning(
        "Database operation unavailable: %s %s (%s)",
        request.method,
        request.url.path,
        type(exc).__name__,
    )

    return JSONResponse(
        status_code=503,
        content={"detail": "Database unavailable"},
    )
