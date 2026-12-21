"""Verify database resource limits and API failure handling."""

import os
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from psycopg import OperationalError
from psycopg.errors import (
    LockNotAvailable,
    QueryCanceled,
    UndefinedTable,
)
from psycopg_pool import PoolTimeout, TooManyRequests

from backend.app.core.database import create_pool
from backend.app.main import app


@pytest.mark.integration
def test_database_resource_limits():
    assert os.getenv("POSTGRES_DB") == "agro_metric_test"
    assert os.getenv("DB_HOST") == "127.0.0.1"
    assert os.getenv("DB_PORT") == "5434"
    assert os.getenv("API_DB_USER") == "agro_metric_reader"

    pool = create_pool()

    try:
        pool.open(wait=True, timeout=10)

        assert pool.min_size == 2
        assert pool.max_size == 5
        assert pool.max_waiting == 20
        assert pool.timeout == 5

        with pool.connection() as conn:
            assert conn.execute(
                "SELECT current_database(), current_user"
            ).fetchone() == (
                "agro_metric_test",
                "agro_metric_reader",
            )

            expected = {
                "statement_timeout": "5s",
                "lock_timeout": "2s",
                "transaction_timeout": "15s",
                "idle_in_transaction_session_timeout": "15s",
                "temp_file_limit": "64MB",
                "work_mem": "4MB",
            }

            for setting, value in expected.items():
                actual = conn.execute(
                    "SELECT current_setting(%s)",
                    (setting,),
                ).fetchone()[0]

                assert actual == value

            assert (
                conn.execute(
                    """
                SELECT rolconnlimit
                FROM pg_roles
                WHERE rolname = current_user
                """
                ).fetchone()[0]
                == 20
            )

            conn.execute("SET LOCAL statement_timeout = '100ms'")

            with pytest.raises(QueryCanceled):
                conn.execute("SELECT pg_sleep(1)")

            conn.rollback()

            assert conn.execute("SELECT 1").fetchone()[0] == 1

    finally:
        pool.close()


@pytest.mark.parametrize(
    "error_type",
    [
        OperationalError,
        QueryCanceled,
        LockNotAvailable,
        PoolTimeout,
        TooManyRequests,
    ],
)
def test_operational_errors_return_safe_response(
    monkeypatch,
    error_type,
):
    monkeypatch.setattr(app.state, "db_pool", object(), raising=False)

    with patch(
        "backend.app.api.analytics.get_overview",
        side_effect=error_type("Internal database details"),
    ):
        response = TestClient(app).get("/api/v1/analytics/overview")

    assert response.status_code == 503
    assert response.json() == {"detail": "Database unavailable"}
    assert "Internal database details" not in response.text
    assert response.headers["X-Content-Type-Options"] == "nosniff"


def test_programming_error_is_not_masked(monkeypatch):
    monkeypatch.setattr(app.state, "db_pool", object(), raising=False)

    with patch(
        "backend.app.api.metadata.fetch_provinces",
        side_effect=UndefinedTable("Internal schema details"),
    ):
        response = TestClient(app, raise_server_exceptions=False).get(
            "/api/v1/metadata/provinces"
        )

    assert response.status_code == 500
    assert "Internal schema details" not in response.text
