"""API integration tests using controlled synthetic data."""

import os

import pytest
from fastapi.testclient import TestClient

from backend.app.main import app

BASE_URL = "/api/v1/analytics"

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client():
    """Require the isolated test database."""

    if (
        os.getenv("POSTGRES_DB") != "agro_metric_test"
        or os.getenv("DB_PORT") != "5434"
        or os.getenv("DB_HOST") != "127.0.0.1"
    ):
        pytest.fail("Integration tests require the isolated test database")

    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="module")
def production_data(client):
    response = client.get(
        f"{BASE_URL}/production-trend",
        params={
            "crop_code": "TEST-PEAR",
            "province_code": "35",
            "year_start": 2020,
            "year_end": 2025,
        },
    )

    assert response.status_code == 200

    return {
        point["year"]: point
        for point in response.json()["data"]
    }


def test_requested_years(production_data):
    assert list(production_data) == list(range(2020, 2026))


def test_reported_production(production_data):
    point = production_data[2020]

    assert point["reported_production_tonnes"] == 100
    assert point["reported_count"] == 1
    assert point["coverage_percentage"] == 100
    assert point["is_complete_coverage"] is True


def test_positive_annual_change(production_data):
    assert production_data[2020]["annual_change_pct"] is None
    assert production_data[2021]["annual_change_pct"] == 20


def test_zero_production(production_data):
    point = production_data[2022]

    assert point["reported_production_tonnes"] == 0
    assert point["zero_count"] == 1
    assert point["missing_count"] == 0
    assert point["coverage_percentage"] == 100
    assert point["annual_change_pct"] == -100


def test_missing_production(production_data):
    point = production_data[2023]

    assert point["reported_production_tonnes"] is None
    assert point["missing_count"] == 1
    assert point["absent_count"] == 0
    assert point["coverage_percentage"] == 0
    assert point["is_complete_coverage"] is False
    assert point["annual_change_pct"] is None


def test_absent_production(production_data):
    point = production_data[2024]

    assert point["reported_production_tonnes"] is None
    assert point["missing_count"] == 0
    assert point["absent_count"] == 1
    assert point["coverage_percentage"] == 0
    assert point["annual_change_pct"] is None


def test_recovery_after_absent_year(production_data):
    point = production_data[2025]

    assert point["reported_production_tonnes"] == 150
    assert point["is_complete_coverage"] is True
    assert point["annual_change_pct"] is None


def test_partial_national_coverage(client):
    response = client.get(
        f"{BASE_URL}/production-trend",
        params={
            "crop_code": "TEST-PEAR",
            "year_start": 2020,
            "year_end": 2020,
        },
    )

    assert response.status_code == 200

    point = response.json()["data"][0]

    assert point["reported_production_tonnes"] == 300
    assert point["reported_count"] == 2
    assert point["absent_count"] == 79
    assert point["expected_province_count"] == 81
    assert point["coverage_percentage"] == 2.47
    assert point["is_complete_coverage"] is False
    assert point["annual_change_pct"] is None
