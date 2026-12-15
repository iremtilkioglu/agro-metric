
import pytest
from fastapi.testclient import TestClient

from backend.app.main import app

BASE_URL = "/api/v1/metadata"


@pytest.fixture(scope="module")
def client():
    """Create an API test client with application lifespan."""

    with TestClient(app) as test_client:
        yield test_client


def test_api_root(client):
    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["name"] == "Agro Metric API"
    assert response.json()["version"] == "1.0.0"


def test_health(client):
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_readiness(client):
    response = client.get("/api/v1/ready")

    assert response.status_code == 200
    assert response.json()["database"] == "connected"


def test_provinces(client):
    response = client.get(f"{BASE_URL}/provinces")

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 81

    expected_codes = {
        f"{code:02d}" for code in range(1, 82)
    }

    actual_codes = {
        province["province_code"] for province in data
    }

    assert actual_codes == expected_codes
    assert data[0]["province_code"] == "01"
    assert data[0]["province_name"] == "Adana"


def test_all_crops(client):
    response = client.get(f"{BASE_URL}/crops")

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 235
    assert len({crop["crop_code"] for crop in data}) == 235


@pytest.mark.parametrize(
    ("category", "expected_count"),
    [
        ("cereals", 96),
        ("fruits", 81),
        ("vegetables", 58),
    ],
)
def test_crop_category_filter(
    client,
    category,
    expected_count,
):
    response = client.get(
        f"{BASE_URL}/crops",
        params={"category": category},
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data) == expected_count

    assert all(
        crop["category_code"] == category
        for crop in data
    )


def test_invalid_crop_category(client):
    response = client.get(
        f"{BASE_URL}/crops",
        params={"category": "invalid"},
    )

    assert response.status_code == 422


def test_categories(client):
    response = client.get(f"{BASE_URL}/categories")

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 3

    assert {
        item["category_code"] for item in data
    } == {"cereals", "fruits", "vegetables"}


def test_indicators(client):
    response = client.get(f"{BASE_URL}/indicators")

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 14

    indicators = {
        item["indicator_code"]: item
        for item in data
    }

    assert indicators["production"]["unit_code"] == "t"
    assert indicators["production"]["requires_crop"] is True

    assert (
        indicators["total_agricultural_area"]["requires_crop"]
        is False
    )


def test_years(client):
    response = client.get(f"{BASE_URL}/years")

    assert response.status_code == 200
    assert response.json() == list(range(2025, 2015, -1))


pytestmark = pytest.mark.dataset
