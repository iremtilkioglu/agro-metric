
"""Integration tests for the agricultural data pipeline."""

import json
from pathlib import Path

import pytest
from shapely.geometry import shape

from scripts.etl.csv_parser import parse_medas_csv
from scripts.etl.normalizer import normalize_dataset
from scripts.etl.value_parser import ValueStatus, parse_value

PROJECT_ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = PROJECT_ROOT / "data"

AGRICULTURE_DIR = DATA_DIR / "raw" / "agriculture"

CEREAL_FILE = (
    AGRICULTURE_DIR / "cereals" / "tahillar_2025.csv"
)

VEGETABLE_FILE = (
    AGRICULTURE_DIR / "vegetables" / "sebzeler_2016_2020.csv"
)

LAND_FILE = (
    AGRICULTURE_DIR / "land" / "tarim_alani_2016_2025.csv"
)

GEO_FILE = (
    DATA_DIR / "processed" / "geo" / "provinces_wgs84.geojson"
)

REPORT_DIR = DATA_DIR / "processed" / "reports"

EXPECTED_CODES = {
    f"{number:02d}"
    for number in range(1, 82)
}


@pytest.mark.parametrize(
    "file_path, expected_rows",
    [
        (CEREAL_FILE, 380),
        (VEGETABLE_FILE, 546),
        (LAND_FILE, 50),
    ],
)
def test_csv_structure(file_path, expected_rows):
    data = parse_medas_csv(file_path)

    assert data.shape == (expected_rows, 84)

    province_codes = {
        column for column in data.columns
        if column.isdigit()
    }

    assert province_codes == EXPECTED_CODES


@pytest.mark.parametrize(
    "file_path, expected_rows",
    [
        (CEREAL_FILE, 30780),
        (VEGETABLE_FILE, 44226),
        (LAND_FILE, 4050),
    ],
)
def test_normalization(file_path, expected_rows):
    data = normalize_dataset(file_path)

    assert len(data) == expected_rows
    assert set(data["province_code"]) == EXPECTED_CODES


def test_known_cereal_observation():
    data = normalize_dataset(CEREAL_FILE)

    observation = data[
        (data["province_code"] == "01")
        & (data["crop_code"] == "01.11.11.00.00.")
        & (data["indicator_code"] == "sown_area")
        & (data["year"] == 2025)
    ]

    assert len(observation) == 1

    parsed = parse_value(
        observation.iloc[0]["raw_value"]
    )

    assert parsed.status == ValueStatus.REPORTED
    assert parsed.value == 21500


def test_land_has_no_crop_code():
    data = normalize_dataset(LAND_FILE)

    assert data["crop_code"].isna().all()


def test_processed_geometry():
    geo_data = json.loads(
        GEO_FILE.read_text(encoding="utf-8")
    )

    features = geo_data["features"]

    assert len(features) == 81

    codes = [
        feature["properties"]["il_kodu"]
        for feature in features
    ]

    assert len(set(codes)) == 81
    assert set(codes) == EXPECTED_CODES

    for feature in features:
        geometry = shape(feature["geometry"])

        assert geometry.is_valid
        assert not geometry.is_empty
        assert geometry.geom_type in {
            "Polygon",
            "MultiPolygon",
        }


def test_data_quality_report():
    report = json.loads(
        (REPORT_DIR / "data_quality_report.json").read_text(
            encoding="utf-8"
        )
    )

    assert report["validation"]["passed"] is True
    assert report["summary"]["total_cells"] == 624753
    assert report["summary"]["valid_numeric"] == 267351
    assert report["summary"]["missing"] == 357402


def test_land_reconciliation_report():
    report = json.loads(
        (REPORT_DIR / "land_reconciliation.json").read_text(
            encoding="utf-8"
        )
    )

    assert report["passed"] is True
    assert report["matched"] == 810
    assert report["mismatched"] == 0


def test_geometry_repair_report():
    report = json.loads(
        (REPORT_DIR / "geometry_repair_report.json").read_text(
            encoding="utf-8"
        )
    )

    assert report["passed"] is True
    assert report["source_unchanged"] is True
    assert report["valid_geometries"] == 81
    assert report["invalid_geometries"] == 0


pytestmark = pytest.mark.dataset
