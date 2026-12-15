
from itertools import pairwise
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from psycopg import OperationalError

from backend.app.main import app

BASE_URL = "/api/v1/analytics"


@pytest.fixture(scope="module")
def client():
    """Create an API test client with application lifespan."""

    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="module")
def overview(client):
    """Fetch the agricultural dataset overview."""

    response = client.get(f"{BASE_URL}/overview")

    assert response.status_code == 200

    return response.json()


def test_overview_response(client):
    response = client.get(f"{BASE_URL}/overview")

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/json"


def test_overview_reference_counts(overview):
    assert overview["province_count"] == 81
    assert overview["crop_count"] == 235
    assert overview["category_count"] == 3
    assert overview["indicator_count"] == 14


def test_overview_year_range(overview):
    assert overview["year_start"] == 2016
    assert overview["year_end"] == 2025


def test_overview_observation_counts(overview):
    assert overview["total_observations"] == 624753
    assert overview["reported_observations"] == 253285
    assert overview["zero_observations"] == 14066
    assert overview["missing_observations"] == 357402
    assert overview["valid_numeric_observations"] == 267351


def test_overview_observation_consistency(overview):
    assert overview["total_observations"] == (
        overview["reported_observations"]
        + overview["zero_observations"]
        + overview["missing_observations"]
    )

    assert overview["valid_numeric_observations"] == (
        overview["reported_observations"]
        + overview["zero_observations"]
    )


def test_overview_coverage_percentage(overview):
    expected_coverage = round(
        overview["valid_numeric_observations"]
        / overview["total_observations"]
        * 100,
        2,
    )

    assert overview["coverage_percentage"] == expected_coverage
    assert overview["coverage_percentage"] == 42.79


def test_overview_database_unavailable(client):
    with patch(
        "backend.app.api.analytics.get_overview",
        side_effect=OperationalError("Simulated database failure"),
    ):
        response = client.get(f"{BASE_URL}/overview")

    assert response.status_code == 503
    assert response.json() == {
        "detail": "Database unavailable",
    }


def test_land_trend_national(client):
    response = client.get(f"{BASE_URL}/land-trend")

    assert response.status_code == 200

    result = response.json()
    data = result["data"]

    assert result["province_code"] is None
    assert result["province_name"] is None
    assert result["indicator_code"] == "total_agricultural_area"
    assert result["unit_code"] == "da"
    assert result["year_start"] == 2016
    assert result["year_end"] == 2025

    assert len(data) == 10
    assert [point["year"] for point in data] == list(
        range(2016, 2026)
    )

    assert data[0]["total_area_da"] == pytest.approx(
        237111591.5
    )

    assert all(
        point["expected_province_count"] == 81
        for point in data
    )


def test_land_trend_province(client):
    response = client.get(
        f"{BASE_URL}/land-trend",
        params={
            "province_code": "35",
            "year_start": 2020,
            "year_end": 2025,
        },
    )

    assert response.status_code == 200

    result = response.json()
    data = result["data"]

    assert result["province_code"] == "35"
    assert result["province_name"] == "İzmir"
    assert result["year_start"] == 2020
    assert result["year_end"] == 2025

    assert len(data) == 6
    assert [point["year"] for point in data] == list(
        range(2020, 2026)
    )

    assert data[0]["total_area_da"] == pytest.approx(
        3256982.7
    )

    assert data[1]["total_area_da"] == pytest.approx(
        3221067.6
    )

    assert all(
        point["expected_province_count"] == 1
        for point in data
    )


def test_land_trend_calculations(client):
    response = client.get(f"{BASE_URL}/land-trend")

    assert response.status_code == 200

    data = response.json()["data"]

    assert data[0]["annual_change_pct"] is None

    for point in data:
        expected_coverage = round(
            100 * point["provinces_with_numeric_data"]
            / point["expected_province_count"],
            2,
        )

        assert point["coverage_percentage"] == pytest.approx(
            expected_coverage
        )

        assert point["is_complete_coverage"] == (
            point["provinces_with_numeric_data"]
            == point["expected_province_count"]
        )

        if point["total_area_da"] is not None:
            assert point["total_area_hectares"] == pytest.approx(
                point["total_area_da"] / 10,
                abs=0.005001,
            )

    for previous, current in pairwise(data):
        if (
            previous["is_complete_coverage"]
            and current["is_complete_coverage"]
            and previous["total_area_da"]
        ):
            expected_change = round(
                100 * (
                    current["total_area_da"]
                    - previous["total_area_da"]
                )
                / previous["total_area_da"],
                2,
            )

            assert current["annual_change_pct"] == pytest.approx(
                expected_change
            )
        else:
            assert current["annual_change_pct"] is None


def test_land_trend_single_year(client):
    response = client.get(
        f"{BASE_URL}/land-trend",
        params={
            "year_start": 2025,
            "year_end": 2025,
        },
    )

    assert response.status_code == 200

    data = response.json()["data"]

    assert len(data) == 1
    assert data[0]["year"] == 2025
    assert data[0]["annual_change_pct"] is None


@pytest.mark.parametrize(
    "params",
    [
        {"year_start": 2015},
        {"year_end": 2026},
        {"year_start": 2025, "year_end": 2020},
        {"province_code": "00"},
        {"province_code": "82"},
        {"province_code": "1"},
        {"province_code": "invalid"},
    ],
)
def test_land_trend_invalid_parameters(client, params):
    response = client.get(
        f"{BASE_URL}/land-trend",
        params=params,
    )

    assert response.status_code == 422


def test_land_trend_province_not_found(client):
    with patch(
        "backend.app.services.analytics.fetch_province_by_code",
        return_value=None,
    ):
        response = client.get(
            f"{BASE_URL}/land-trend",
            params={"province_code": "35"},
        )

    assert response.status_code == 404


def test_land_trend_database_unavailable(client):
    with patch(
        "backend.app.api.analytics.get_land_trend",
        side_effect=OperationalError("Simulated database failure"),
    ):
        response = client.get(f"{BASE_URL}/land-trend")

    assert response.status_code == 503
    assert response.json() == {
        "detail": "Database unavailable",
    }


PEAR_CROP_CODE = "01.24.21.00.00."


def test_production_trend_national(client):
    response = client.get(
        f"{BASE_URL}/production-trend",
        params={"crop_code": PEAR_CROP_CODE},
    )

    assert response.status_code == 200

    result = response.json()
    data = result["data"]

    assert result["crop_code"] == PEAR_CROP_CODE
    assert result["crop_name"] == "Armut"
    assert result["category_code"] == "fruits"
    assert result["province_code"] is None
    assert result["province_name"] is None
    assert result["indicator_code"] == "production"
    assert result["unit_code"] == "t"
    assert result["year_start"] == 2016
    assert result["year_end"] == 2025

    assert len(data) == 10
    assert [point["year"] for point in data] == list(
        range(2016, 2026)
    )

    assert data[0]["reported_production_tonnes"] == 472250
    assert data[-1]["reported_production_tonnes"] == 424900

    assert all(
        point["expected_province_count"] == 81
        for point in data
    )


def test_production_trend_province(client):
    response = client.get(
        f"{BASE_URL}/production-trend",
        params={
            "crop_code": PEAR_CROP_CODE,
            "province_code": "35",
            "year_start": 2020,
            "year_end": 2025,
        },
    )

    assert response.status_code == 200

    result = response.json()
    data = result["data"]

    assert result["province_code"] == "35"
    assert result["province_name"] == "İzmir"
    assert result["year_start"] == 2020
    assert result["year_end"] == 2025

    assert len(data) == 6
    assert [point["year"] for point in data] == list(
        range(2020, 2026)
    )

    assert [
        point["reported_production_tonnes"]
        for point in data
    ] == [4661, 4482, 4813, 4887, 4929, 5479]

    assert all(
        point["expected_province_count"] == 1
        and point["is_complete_coverage"]
        and point["coverage_percentage"] == 100
        for point in data
    )


@pytest.mark.parametrize("province_code", [None, "35"])
def test_production_trend_coverage_consistency(
    client,
    province_code,
):
    params = {"crop_code": PEAR_CROP_CODE}

    if province_code is not None:
        params["province_code"] = province_code

    response = client.get(
        f"{BASE_URL}/production-trend",
        params=params,
    )

    assert response.status_code == 200

    for point in response.json()["data"]:
        assert point["expected_province_count"] == (
            point["reported_count"]
            + point["zero_count"]
            + point["missing_count"]
            + point["absent_count"]
        )

        assert point["provinces_with_numeric_data"] == (
            point["reported_count"]
            + point["zero_count"]
        )

        expected_coverage = round(
            100 * point["provinces_with_numeric_data"]
            / point["expected_province_count"],
            2,
        )

        assert point["coverage_percentage"] == pytest.approx(
            expected_coverage
        )

        assert point["is_complete_coverage"] == (
            point["provinces_with_numeric_data"]
            == point["expected_province_count"]
        )


def test_production_trend_incomplete_coverage(client):
    response = client.get(
        f"{BASE_URL}/production-trend",
        params={"crop_code": PEAR_CROP_CODE},
    )

    assert response.status_code == 200

    data = response.json()["data"]

    for point in data:
        assert point["missing_count"] == 1
        assert point["absent_count"] == 0
        assert point["coverage_percentage"] == 98.77
        assert point["is_complete_coverage"] is False
        assert point["annual_change_pct"] is None

    assert data[-1]["reported_count"] == 78
    assert data[-1]["zero_count"] == 2


def test_production_trend_annual_change(client):
    response = client.get(
        f"{BASE_URL}/production-trend",
        params={
            "crop_code": PEAR_CROP_CODE,
            "province_code": "35",
            "year_start": 2020,
            "year_end": 2025,
        },
    )

    assert response.status_code == 200

    data = response.json()["data"]

    assert data[0]["annual_change_pct"] is None

    for previous, current in pairwise(data):
        expected_change = round(
            100 * (
                current["reported_production_tonnes"]
                - previous["reported_production_tonnes"]
            )
            / previous["reported_production_tonnes"],
            2,
        )

        assert current["annual_change_pct"] == pytest.approx(
            expected_change
        )

    assert data[-1]["annual_change_pct"] == 11.16


def test_production_trend_single_year(client):
    response = client.get(
        f"{BASE_URL}/production-trend",
        params={
            "crop_code": PEAR_CROP_CODE,
            "year_start": 2025,
            "year_end": 2025,
        },
    )

    assert response.status_code == 200

    data = response.json()["data"]

    assert len(data) == 1
    assert data[0]["year"] == 2025
    assert data[0]["annual_change_pct"] is None


@pytest.mark.parametrize(
    "params",
    [
        {},
        {"crop_code": ""},
        {"crop_code": "x" * 256},
        {"crop_code": PEAR_CROP_CODE, "year_start": 2015},
        {"crop_code": PEAR_CROP_CODE, "year_end": 2026},
        {
            "crop_code": PEAR_CROP_CODE,
            "year_start": 2025,
            "year_end": 2020,
        },
        {"crop_code": PEAR_CROP_CODE, "province_code": "00"},
        {"crop_code": PEAR_CROP_CODE, "province_code": "82"},
        {"crop_code": PEAR_CROP_CODE, "province_code": "1"},
    ],
)
def test_production_trend_invalid_parameters(client, params):
    response = client.get(
        f"{BASE_URL}/production-trend",
        params=params,
    )

    assert response.status_code == 422


def test_production_trend_crop_not_found(client):
    response = client.get(
        f"{BASE_URL}/production-trend",
        params={"crop_code": "nonexistent-crop"},
    )

    assert response.status_code == 404


def test_production_trend_province_not_found(client):
    with patch(
        "backend.app.services.analytics.fetch_province_by_code",
        return_value=None,
    ):
        response = client.get(
            f"{BASE_URL}/production-trend",
            params={
                "crop_code": PEAR_CROP_CODE,
                "province_code": "35",
            },
        )

    assert response.status_code == 404


def test_production_trend_database_unavailable(client):
    with patch(
        "backend.app.api.analytics.get_production_trend",
        side_effect=OperationalError("Simulated database failure"),
    ):
        response = client.get(
            f"{BASE_URL}/production-trend",
            params={"crop_code": PEAR_CROP_CODE},
        )

    assert response.status_code == 503
    assert response.json() == {
        "detail": "Database unavailable",
    }


pytestmark = pytest.mark.dataset


def test_province_ranking_default_response(client):
    response = client.get(
        f"{BASE_URL}/province-ranking",
        params={"crop_code": PEAR_CROP_CODE},
    )

    assert response.status_code == 200

    payload = response.json()

    assert payload["crop_code"] == PEAR_CROP_CODE
    assert payload["crop_name"] == "Armut"
    assert payload["category_code"] == "fruits"
    assert payload["year"] == 2025
    assert payload["unit_code"] == "t"
    assert payload["limit"] == 10
    assert payload["returned_count"] == 10
    assert len(payload["data"]) == 10


def test_province_ranking_known_production_values(client):
    response = client.get(
        f"{BASE_URL}/province-ranking",
        params={
            "crop_code": PEAR_CROP_CODE,
            "year": 2025,
            "limit": 10,
        },
    )

    assert response.status_code == 200

    payload = response.json()
    first = payload["data"][0]

    assert payload["reported_production_tonnes"] == 424900
    assert first["rank"] == 1
    assert first["province_code"] == "16"
    assert first["province_name"] == "Bursa"
    assert first["production_tonnes"] == 207161
    assert first["production_share_pct"] == 48.76


def test_province_ranking_order_and_shares(client):
    response = client.get(
        f"{BASE_URL}/province-ranking",
        params={
            "crop_code": PEAR_CROP_CODE,
            "year": 2025,
            "limit": 81,
        },
    )

    assert response.status_code == 200

    payload = response.json()
    data = payload["data"]
    total = payload["reported_production_tonnes"]

    assert len(data) == 80
    assert payload["returned_count"] == 80
    assert len({item["province_code"] for item in data}) == 80

    for previous, current in pairwise(data):
        assert previous["production_tonnes"] >= current["production_tonnes"]

    for index, item in enumerate(data, start=1):
        expected_rank = 1 + sum(
            other["production_tonnes"] > item["production_tonnes"]
            for other in data
        )

        assert item["rank"] == expected_rank
        assert item["rank"] <= index
        assert item["value_status"] in {"REPORTED", "ZERO"}

        expected_share = round(
            100 * item["production_tonnes"] / total, 2
        )

        assert item["production_share_pct"] == pytest.approx(
            expected_share, abs=0.01, rel=0
        )

    assert sum(
        item["production_tonnes"] for item in data
    ) == pytest.approx(total, abs=0.01, rel=0)

    zero_items = [
        item for item in data
        if item["value_status"] == "ZERO"
    ]

    assert len(zero_items) == 2

    for item in zero_items:
        assert item["production_tonnes"] == 0
        assert item["production_share_pct"] == 0


def test_province_ranking_coverage(client):
    response = client.get(
        f"{BASE_URL}/province-ranking",
        params={"crop_code": PEAR_CROP_CODE},
    )

    assert response.status_code == 200

    payload = response.json()

    assert payload["reported_count"] == 78
    assert payload["zero_count"] == 2
    assert payload["missing_count"] == 1
    assert payload["absent_count"] == 0
    assert payload["provinces_with_numeric_data"] == 80
    assert payload["expected_province_count"] == 81
    assert payload["coverage_percentage"] == 98.77
    assert payload["is_complete_coverage"] is False


def test_province_ranking_limit_preserves_national_statistics(client):
    responses = [
        client.get(
            f"{BASE_URL}/province-ranking",
            params={
                "crop_code": PEAR_CROP_CODE,
                "year": 2025,
                "limit": limit,
            },
        )
        for limit in (1, 10, 81)
    ]

    assert all(
        response.status_code == 200
        for response in responses
    )

    first, top_ten, full = [
        response.json() for response in responses
    ]

    assert first["returned_count"] == 1
    assert top_ten["returned_count"] == 10
    assert full["returned_count"] == 80

    assert first["data"] == full["data"][:1]
    assert top_ten["data"] == full["data"][:10]

    for payload in (first, top_ten):
        assert (
            payload["reported_production_tonnes"]
            == full["reported_production_tonnes"]
        )
        assert (
            payload["coverage_percentage"]
            == full["coverage_percentage"]
        )


@pytest.mark.parametrize(
    "params",
    [
        {},
        {"crop_code": ""},
        {"crop_code": "x" * 256},
        {"crop_code": PEAR_CROP_CODE, "year": 2015},
        {"crop_code": PEAR_CROP_CODE, "year": 2026},
        {"crop_code": PEAR_CROP_CODE, "limit": 0},
        {"crop_code": PEAR_CROP_CODE, "limit": 82},
    ],
)
def test_province_ranking_invalid_parameters(client, params):
    response = client.get(
        f"{BASE_URL}/province-ranking",
        params=params,
    )

    assert response.status_code == 422


def test_province_ranking_crop_not_found(client):
    response = client.get(
        f"{BASE_URL}/province-ranking",
        params={"crop_code": "NONEXISTENT-CROP"},
    )

    assert response.status_code == 404


def test_province_ranking_database_unavailable(client):
    with patch(
        "backend.app.api.analytics.get_province_ranking",
        side_effect=OperationalError("Database unavailable"),
    ):
        response = client.get(
            f"{BASE_URL}/province-ranking",
            params={"crop_code": PEAR_CROP_CODE},
        )

    assert response.status_code == 503
    assert response.json()["detail"] == "Database unavailable"


@pytest.fixture(scope="module")
def production_map_payload(client):
    response = client.get(
        f"{BASE_URL}/production-map",
        params={
            "crop_code": "01.24.21.00.00.",
            "year": 2025,
        },
    )

    assert response.status_code == 200

    return response.json()


def test_production_map_metadata(production_map_payload):
    payload = production_map_payload

    assert payload["crop_code"] == "01.24.21.00.00."
    assert payload["crop_name"] == "Armut"
    assert payload["category_code"] == "fruits"
    assert payload["year"] == 2025
    assert payload["indicator_code"] == "production"
    assert payload["unit_code"] == "t"


def test_production_map_all_provinces(production_map_payload):
    payload = production_map_payload

    codes = [
        item["province_code"]
        for item in payload["data"]
    ]

    assert payload["returned_count"] == 81
    assert len(codes) == 81
    assert codes == [f"{i:02d}" for i in range(1, 82)]


def test_production_map_coverage(production_map_payload):
    payload = production_map_payload

    assert payload["reported_production_tonnes"] == 424900
    assert payload["reported_count"] == 78
    assert payload["zero_count"] == 2
    assert payload["missing_count"] == 1
    assert payload["absent_count"] == 0
    assert payload["provinces_with_numeric_data"] == 80
    assert payload["expected_province_count"] == 81
    assert payload["coverage_percentage"] == 98.77
    assert payload["is_complete_coverage"] is False


def test_production_map_value_statuses(production_map_payload):
    items = {
        item["province_code"]: item
        for item in production_map_payload["data"]
    }

    missing = items["36"]

    assert missing["province_name"] == "Kars"
    assert missing["value_status"] == "MISSING"
    assert missing["production_tonnes"] is None
    assert missing["production_share_pct"] is None
    assert missing["rank"] is None

    for code in ("68", "71"):
        item = items[code]

        assert item["value_status"] == "ZERO"
        assert item["production_tonnes"] == 0
        assert item["production_share_pct"] == 0
        assert item["rank"] == 79


def test_production_map_ranking_consistency(
    client,
    production_map_payload,
):
    response = client.get(
        f"{BASE_URL}/province-ranking",
        params={
            "crop_code": "01.24.21.00.00.",
            "year": 2025,
            "limit": 81,
        },
    )

    assert response.status_code == 200

    ranking = response.json()

    numeric_items = {
        item["province_code"]: item
        for item in production_map_payload["data"]
        if item["production_tonnes"] is not None
    }

    ranked_items = {
        item["province_code"]: item
        for item in ranking["data"]
    }

    assert numeric_items == ranked_items

    for field in (
        "reported_production_tonnes",
        "reported_count",
        "zero_count",
        "missing_count",
        "absent_count",
        "provinces_with_numeric_data",
        "expected_province_count",
        "coverage_percentage",
        "is_complete_coverage",
    ):
        assert production_map_payload[field] == ranking[field]


@pytest.mark.parametrize(
    "params",
    [
        {},
        {"crop_code": ""},
        {"crop_code": "x" * 256},
        {
            "crop_code": "01.24.21.00.00.",
            "year": 2015,
        },
        {
            "crop_code": "01.24.21.00.00.",
            "year": 2026,
        },
    ],
)
def test_production_map_invalid_parameters(client, params):
    response = client.get(
        f"{BASE_URL}/production-map",
        params=params,
    )

    assert response.status_code == 422


def test_production_map_crop_not_found(client):
    response = client.get(
        f"{BASE_URL}/production-map",
        params={"crop_code": "NONEXISTENT-CROP"},
    )

    assert response.status_code == 404


def test_production_map_database_unavailable(client):
    with patch(
        "backend.app.api.analytics.get_production_map",
        side_effect=OperationalError("Database unavailable"),
    ):
        response = client.get(
            f"{BASE_URL}/production-map",
            params={"crop_code": "01.24.21.00.00."},
        )

    assert response.status_code == 503
    assert response.json()["detail"] == "Database unavailable"
