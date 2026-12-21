"""Regression tests for HTTP security policies."""

import pytest
from fastapi.testclient import TestClient

from backend.app.main import app


@pytest.mark.parametrize(
    ("path", "expected_status"),
    [
        ("/", 200),
        ("/api/v1/health", 200),
        ("/api/v1/nonexistent", 404),
        ("/api/v1/analytics/production-map", 422),
    ],
)
def test_security_headers(path, expected_status):
    client = TestClient(app)

    response = client.get(path)

    assert response.status_code == expected_status
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"
    assert (
        response.headers["referrer-policy"]
        == "strict-origin-when-cross-origin"
    )
    assert (
        response.headers["permissions-policy"]
        == "camera=(), microphone=(), geolocation=()"
    )


def test_untrusted_origin_has_no_cors_permission():
    client = TestClient(app)

    response = client.get(
        "/api/v1/health",
        headers={"Origin": "https://untrusted.example"},
    )

    assert response.status_code == 200
    assert "access-control-allow-origin" not in response.headers
    assert "access-control-allow-credentials" not in response.headers


def test_untrusted_cors_preflight_is_not_allowed():
    client = TestClient(app)

    response = client.options(
        "/api/v1/health",
        headers={
            "Origin": "https://untrusted.example",
            "Access-Control-Request-Method": "GET",
        },
    )

    assert response.status_code == 405
    assert "access-control-allow-origin" not in response.headers
    assert response.headers["x-content-type-options"] == "nosniff"
