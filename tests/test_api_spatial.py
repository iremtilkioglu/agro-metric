"""Regression tests for the spatial API."""

from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from psycopg import OperationalError
from shapely.geometry import shape

from backend.app.main import app

pytestmark = pytest.mark.dataset

BASE_URL = "/api/v1/spatial"


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="module")
def province_response(client):
    return client.get(f"{BASE_URL}/provinces")


@pytest.fixture(scope="module")
def features(province_response):
    assert province_response.status_code == 200
    return province_response.json()["features"]


def test_spatial_response(province_response):
    assert province_response.status_code == 200
    assert province_response.headers["content-type"].startswith(
        "application/json"
    )
    assert province_response.json()["type"] == "FeatureCollection"


def test_spatial_province_count(features):
    assert len(features) == 81


def test_spatial_province_codes(features):
    codes = [
        feature["properties"]["province_code"]
        for feature in features
    ]

    assert len(set(codes)) == 81
    assert codes == [f"{i:02d}" for i in range(1, 82)]


def test_spatial_feature_structure(features):
    for feature in features:
        assert feature["type"] == "Feature"
        assert feature["geometry"]["type"] == "MultiPolygon"
        assert feature["properties"]["province_name"]
        assert feature["geometry"]["coordinates"]


def test_spatial_geometry_validity(features):
    for feature in features:
        geometry = shape(feature["geometry"])
        code = feature["properties"]["province_code"]

        assert geometry.geom_type == "MultiPolygon", code
        assert geometry.is_valid, code
        assert not geometry.is_empty, code


def test_spatial_coordinate_bounds(features):
    for feature in features:
        geometry = shape(feature["geometry"])
        min_lon, min_lat, max_lon, max_lat = geometry.bounds

        assert 25 <= min_lon <= max_lon <= 45
        assert 35 <= min_lat <= max_lat <= 43


def test_spatial_metadata_consistency(client, features):
    response = client.get("/api/v1/metadata/provinces")

    assert response.status_code == 200

    metadata = {
        item["province_code"]: item["province_name"]
        for item in response.json()
    }

    spatial = {
        feature["properties"]["province_code"]:
        feature["properties"]["province_name"]
        for feature in features
    }

    assert spatial == metadata


def test_spatial_database_unavailable(client):
    with patch(
        "backend.app.api.spatial.get_province_geometries",
        side_effect=OperationalError("Database unavailable"),
    ):
        response = client.get(f"{BASE_URL}/provinces")

    assert response.status_code == 503
    assert response.json()["detail"] == "Database unavailable"
