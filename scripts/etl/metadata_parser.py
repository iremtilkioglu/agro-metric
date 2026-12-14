
"""Parse agricultural indicators, product codes and units."""

import re
from dataclasses import dataclass

CROP_PATTERN = re.compile(
    r"^(?P<indicator>.+?) ve "
    r"(?P<crop_code>\d+(?:\.\d+)+\.?) "
    r"\((?P<crop_name>.+)\) - "
    r"(?P<unit>.+)$"
)


UNIT_MAPPING = {
    "Dekar": "da",
    "Ton": "t",
    "Kg/Dekar": "kg/da",
    "Kg/Meyve Veren Ağaç": "kg/tree",
    "Adet Sayısı": "count",
}


INDICATOR_MAPPING = {
    "Ekilen Alan": "sown_area",
    "Hasat Edilen Alan": "harvested_area",
    "Üretim Miktarı": "production",
    "Toplu Meyveliklerin Alanı": "orchard_area",
    "Meyve Veren Yaşta Ağaç Sayısı": "bearing_tree_count",
    "Meyve Vermeyen Yaşta Ağaç Sayısı": "non_bearing_tree_count",
}


LAND_MAPPING = {
    "Tahıllar Ve Diğer Bitkisel Ürünlerin Alanı": "field_crop_area",
    "Nadas Alanı": "fallow_area",
    "Sebze Alanı": "vegetable_area",
    "Süs Bitkileri Alanı": "ornamental_area",
    "Meyveler, İçecek Ve Baharat Bitkileri Alanı": "fruit_crop_area",
}


@dataclass(frozen=True)
class IndicatorMetadata:
    """Structured agricultural indicator metadata."""

    indicator_code: str
    indicator_name: str
    crop_code: str | None
    crop_name: str | None
    unit: str
    original_unit: str
    original_breakdown: str


def normalize_unit(unit: str) -> str:
    """Convert a source unit into a standard identifier."""

    if unit not in UNIT_MAPPING:
        raise ValueError(f"Unsupported unit: {unit}")

    return UNIT_MAPPING[unit]


def normalize_indicator(
    indicator: str,
    unit: str,
) -> str:
    """Resolve an indicator using its meaning and unit."""

    if indicator == "Verim":
        if unit == "kg/da":
            return "area_yield"

        if unit == "kg/tree":
            return "tree_yield"

        raise ValueError(
            f"Unsupported yield unit: {unit}"
        )

    if indicator not in INDICATOR_MAPPING:
        raise ValueError(
            f"Unsupported indicator: {indicator}"
        )

    return INDICATOR_MAPPING[indicator]


def parse_crop_breakdown(
    breakdown: str,
) -> IndicatorMetadata:
    """Parse metadata for crop-related observations."""

    match = CROP_PATTERN.fullmatch(breakdown.strip())

    if not match:
        raise ValueError(
            f"Invalid crop breakdown: {breakdown}"
        )

    fields = match.groupdict()

    original_unit = fields["unit"].strip()
    unit = normalize_unit(original_unit)

    indicator_name = fields["indicator"].strip()

    indicator_code = normalize_indicator(
        indicator_name,
        unit,
    )

    return IndicatorMetadata(
        indicator_code=indicator_code,
        indicator_name=indicator_name,
        crop_code=fields["crop_code"],
        crop_name=fields["crop_name"].strip(),
        unit=unit,
        original_unit=original_unit,
        original_breakdown=breakdown,
    )


def parse_land_breakdown(
    breakdown: str,
) -> IndicatorMetadata:
    """Parse agricultural land indicators."""

    cleaned = breakdown.strip()

    if cleaned == "Dekar":
        indicator_name = "Tarım Alanı"
        indicator_code = "total_agricultural_area"
        original_unit = "Dekar"

    else:
        indicator_name, separator, original_unit = (
            cleaned.rpartition(" - ")
        )

        if not separator:
            raise ValueError(
                f"Invalid land breakdown: {breakdown}"
            )

        if indicator_name not in LAND_MAPPING:
            raise ValueError(
                f"Unsupported land indicator: {indicator_name}"
            )

        indicator_code = LAND_MAPPING[indicator_name]

    unit = normalize_unit(original_unit)

    if unit != "da":
        raise ValueError(
            f"Invalid agricultural land unit: {unit}"
        )

    return IndicatorMetadata(
        indicator_code=indicator_code,
        indicator_name=indicator_name,
        crop_code=None,
        crop_name=None,
        unit=unit,
        original_unit=original_unit,
        original_breakdown=breakdown,
    )


def parse_metadata(
    dataset_name: str,
    breakdown: str,
) -> IndicatorMetadata:
    """Select the appropriate metadata parser."""

    if dataset_name.strip() == "Tarım Alanı":
        return parse_land_breakdown(breakdown)

    return parse_crop_breakdown(breakdown)
