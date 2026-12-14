
"""Unit tests for agricultural metadata parsing."""

import pytest

from scripts.etl.metadata_parser import parse_metadata


def test_cereal_metadata():
    result = parse_metadata(
        "Tahıllar Ve Diğer Bitkisel Ürünler",
        "Ekilen Alan ve 01.11.11.00.00. (Durum Buğdayı) - Dekar",
    )

    assert result.indicator_code == "sown_area"
    assert result.crop_code == "01.11.11.00.00."
    assert result.crop_name == "Durum Buğdayı"
    assert result.unit == "da"


def test_nested_parentheses():
    result = parse_metadata(
        "Tahıllar Ve Diğer Bitkisel Ürünler",
        "Ekilen Alan ve 01.11.31.00.01. (Arpa (Biralık)) - Dekar",
    )

    assert result.crop_name == "Arpa (Biralık)"


def test_area_yield():
    result = parse_metadata(
        "Sebzeler",
        "Verim ve 01.11.61.00.01. (Fasulye, Taze) - Kg/Dekar",
    )

    assert result.indicator_code == "area_yield"
    assert result.unit == "kg/da"


def test_tree_yield():
    result = parse_metadata(
        "Meyveler Içecek Ve Baharat Bitkileri",
        "Verim ve 01.21.11.01.01. "
        "(Sofralık Üzüm, Çekirdekli) - Kg/Meyve Veren Ağaç",
    )

    assert result.indicator_code == "tree_yield"
    assert result.unit == "kg/tree"


def test_land_category():
    result = parse_metadata(
        "Tarım Alanı",
        "Nadas Alanı - Dekar",
    )

    assert result.indicator_code == "fallow_area"
    assert result.crop_code is None
    assert result.crop_name is None
    assert result.unit == "da"


def test_total_land():
    result = parse_metadata(
        "Tarım Alanı",
        "Dekar",
    )

    assert result.indicator_code == "total_agricultural_area"
    assert result.crop_code is None


def test_invalid_breakdown():
    with pytest.raises(ValueError):
        parse_metadata("Sebzeler", "Invalid breakdown")


def test_unsupported_unit():
    with pytest.raises(ValueError, match="Unsupported unit"):
        parse_metadata(
            "Sebzeler",
            "Üretim Miktarı ve 01.11.61.00.01. "
            "(Fasulye, Taze) - Unknown",
        )


def test_unsupported_indicator():
    with pytest.raises(ValueError, match="Unsupported indicator"):
        parse_metadata(
            "Sebzeler",
            "Unknown Indicator ve 01.11.61.00.01. "
            "(Fasulye, Taze) - Dekar",
        )
