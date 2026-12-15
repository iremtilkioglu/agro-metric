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


def fetch_ranking(client, year, limit=81):
    response = client.get(
        f"{BASE_URL}/province-ranking",
        params={
            "crop_code": "TEST-PEAR",
            "year": year,
            "limit": limit,
        },
    )

    assert response.status_code == 200

    return response.json()


def test_ranking_production_order(client):
    payload = fetch_ranking(client, 2020)
    data = payload["data"]

    assert payload["reported_production_tonnes"] == 300
    assert payload["returned_count"] == 2

    assert [item["province_code"] for item in data] == [
        "01", "35"
    ]
    assert [item["rank"] for item in data] == [1, 2]
    assert [item["production_tonnes"] for item in data] == [
        200, 100
    ]
    assert [item["production_share_pct"] for item in data] == [
        66.67, 33.33
    ]


def test_ranking_limit_preserves_share(client):
    payload = fetch_ranking(client, 2020, limit=1)

    assert payload["returned_count"] == 1
    assert payload["reported_production_tonnes"] == 300
    assert payload["data"][0]["production_share_pct"] == 66.67
    assert payload["provinces_with_numeric_data"] == 2


def test_ranking_equal_production(client):
    payload = fetch_ranking(client, 2019)
    data = payload["data"]

    assert payload["reported_production_tonnes"] == 200
    assert payload["returned_count"] == 2

    assert [item["rank"] for item in data] == [1, 1]
    assert [item["province_code"] for item in data] == [
        "01", "35"
    ]
    assert [item["production_share_pct"] for item in data] == [
        50, 50
    ]

    limited = fetch_ranking(client, 2019, limit=1)

    assert limited["data"] == data[:1]


def test_ranking_includes_zero_production(client):
    payload = fetch_ranking(client, 2021)
    data = payload["data"]

    assert payload["reported_production_tonnes"] == 120
    assert payload["reported_count"] == 1
    assert payload["zero_count"] == 1
    assert payload["returned_count"] == 2

    assert data[0]["production_share_pct"] == 100

    assert data[1]["province_code"] == "01"
    assert data[1]["rank"] == 2
    assert data[1]["production_tonnes"] == 0
    assert data[1]["production_share_pct"] == 0
    assert data[1]["value_status"] == "ZERO"


def test_ranking_zero_total_production(client):
    payload = fetch_ranking(client, 2022)

    assert payload["reported_production_tonnes"] == 0
    assert payload["returned_count"] == 1
    assert payload["zero_count"] == 1
    assert payload["data"][0]["production_share_pct"] is None


def test_ranking_excludes_missing_production(client):
    payload = fetch_ranking(client, 2023)

    assert payload["reported_production_tonnes"] is None
    assert payload["missing_count"] == 1
    assert payload["absent_count"] == 80
    assert payload["returned_count"] == 0
    assert payload["coverage_percentage"] == 0
    assert payload["data"] == []


def test_ranking_no_observations(client):
    payload = fetch_ranking(client, 2024)

    assert payload["reported_production_tonnes"] is None
    assert payload["reported_count"] == 0
    assert payload["zero_count"] == 0
    assert payload["missing_count"] == 0
    assert payload["absent_count"] == 81
    assert payload["returned_count"] == 0
    assert payload["coverage_percentage"] == 0
    assert payload["is_complete_coverage"] is False
    assert payload["data"] == []


def test_ranking_partial_national_coverage(client):
    payload = fetch_ranking(client, 2020)

    assert payload["reported_count"] == 2
    assert payload["zero_count"] == 0
    assert payload["missing_count"] == 0
    assert payload["absent_count"] == 79
    assert payload["provinces_with_numeric_data"] == 2
    assert payload["expected_province_count"] == 81
    assert payload["coverage_percentage"] == 2.47
    assert payload["is_complete_coverage"] is False


@pytest.fixture(scope="module")
def spatial_payload(client):
    response = client.get("/api/v1/spatial/provinces")

    assert response.status_code == 200

    return response.json()


def test_spatial_fixture_response(spatial_payload):
    assert spatial_payload["type"] == "FeatureCollection"
    assert len(spatial_payload["features"]) == 2


def test_spatial_fixture_province_order(spatial_payload):
    properties = [
        feature["properties"]
        for feature in spatial_payload["features"]
    ]

    assert properties == [
        {"province_code": "01", "province_name": "Adana"},
        {"province_code": "35", "province_name": "İzmir"},
    ]


def test_spatial_fixture_geometry_structure(spatial_payload):
    for feature in spatial_payload["features"]:
        assert feature["type"] == "Feature"
        assert feature["geometry"]["type"] == "MultiPolygon"
        assert feature["geometry"]["coordinates"]


def test_spatial_fixture_geometry_validity(spatial_payload):
    from shapely.geometry import shape

    expected_bounds = {
        "01": (35, 37, 35.1, 37.1),
        "35": (27, 38, 27.1, 38.1),
    }

    for feature in spatial_payload["features"]:
        geometry = shape(feature["geometry"])
        code = feature["properties"]["province_code"]

        assert geometry.is_valid
        assert not geometry.is_empty
        assert geometry.geom_type == "MultiPolygon"
        assert geometry.bounds == pytest.approx(
            expected_bounds[code],
            rel=0,
            abs=1e-9,
        )


def test_spatial_fixture_metadata_consistency(
    client,
    spatial_payload,
):
    response = client.get("/api/v1/metadata/provinces")

    assert response.status_code == 200

    metadata = {
        item["province_code"]: item["province_name"]
        for item in response.json()
    }

    spatial = {
        feature["properties"]["province_code"]:
        feature["properties"]["province_name"]
        for feature in spatial_payload["features"]
    }

    assert spatial == metadata


def fetch_production_map_payload(client, year):
    response = client.get(
        f"{BASE_URL}/production-map",
        params={
            "crop_code": "TEST-PEAR",
            "year": year,
        },
    )

    assert response.status_code == 200

    return response.json()


def test_map_fixture_province_count(client):
    payload = fetch_production_map_payload(client, 2020)

    assert payload["returned_count"] == 2
    assert payload["expected_province_count"] == 81

    assert [
        item["province_code"]
        for item in payload["data"]
    ] == ["01", "35"]


def test_map_fixture_reported_values(client):
    payload = fetch_production_map_payload(client, 2020)
    data = payload["data"]

    assert payload["reported_production_tonnes"] == 300
    assert payload["reported_count"] == 2
    assert payload["absent_count"] == 79
    assert payload["coverage_percentage"] == 2.47

    assert data[0]["production_tonnes"] == 200
    assert data[0]["rank"] == 1
    assert data[0]["production_share_pct"] == 66.67
    assert data[0]["value_status"] == "REPORTED"

    assert data[1]["production_tonnes"] == 100
    assert data[1]["rank"] == 2
    assert data[1]["production_share_pct"] == 33.33


def test_map_fixture_equal_production(client):
    payload = fetch_production_map_payload(client, 2019)

    assert payload["reported_production_tonnes"] == 200

    for item in payload["data"]:
        assert item["rank"] == 1
        assert item["production_share_pct"] == 50


def test_map_fixture_zero_production(client):
    payload = fetch_production_map_payload(client, 2021)
    item = payload["data"][0]

    assert item["province_code"] == "01"
    assert item["value_status"] == "ZERO"
    assert item["production_tonnes"] == 0
    assert item["production_share_pct"] == 0
    assert item["rank"] == 2


def test_map_fixture_zero_total(client):
    payload = fetch_production_map_payload(client, 2022)
    item = payload["data"][1]

    assert payload["reported_production_tonnes"] == 0
    assert item["province_code"] == "35"
    assert item["value_status"] == "ZERO"
    assert item["production_tonnes"] == 0
    assert item["production_share_pct"] is None
    assert item["rank"] == 1


def test_map_fixture_missing_and_absent(client):
    payload = fetch_production_map_payload(client, 2023)
    data = payload["data"]

    assert payload["reported_production_tonnes"] is None
    assert payload["missing_count"] == 1
    assert payload["absent_count"] == 80

    assert data[0]["value_status"] == "ABSENT"
    assert data[1]["value_status"] == "MISSING"

    for item in data:
        assert item["production_tonnes"] is None
        assert item["production_share_pct"] is None
        assert item["rank"] is None


def test_map_fixture_no_observations(client):
    payload = fetch_production_map_payload(client, 2024)

    assert payload["returned_count"] == 2
    assert payload["absent_count"] == 81
    assert payload["coverage_percentage"] == 0
    assert payload["reported_production_tonnes"] is None

    for item in payload["data"]:
        assert item["value_status"] == "ABSENT"
        assert item["production_tonnes"] is None
        assert item["production_share_pct"] is None
        assert item["rank"] is None


def test_map_fixture_ranking_consistency(client):
    for year in range(2019, 2026):
        payload = fetch_production_map_payload(client, year)
        ranking = fetch_ranking(client, year)

        numeric_items = {
            item["province_code"]: item
            for item in payload["data"]
            if item["production_tonnes"] is not None
        }

        ranked_items = {
            item["province_code"]: item
            for item in ranking["data"]
        }

        assert numeric_items == ranked_items, year


def test_map_fixture_spatial_consistency(
    client,
    spatial_payload,
):
    payload = fetch_production_map_payload(client, 2020)

    map_provinces = {
        item["province_code"]: item["province_name"]
        for item in payload["data"]
    }

    spatial_provinces = {
        feature["properties"]["province_code"]:
        feature["properties"]["province_name"]
        for feature in spatial_payload["features"]
    }

    assert map_provinces == spatial_provinces
