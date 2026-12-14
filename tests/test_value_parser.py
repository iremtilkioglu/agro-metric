
"""Unit tests for agricultural value parsing."""

from decimal import Decimal

import pytest

from scripts.etl.value_parser import (
    ValueStatus,
    parse_value,
)


@pytest.mark.parametrize(
    "raw, expected_value, expected_status",
    [
        ("21500.0", Decimal("21500.0"), ValueStatus.REPORTED),
        ("64967.6", Decimal("64967.6"), ValueStatus.REPORTED),
        ("0", Decimal(0), ValueStatus.ZERO),
        ("0.0", Decimal("0.0"), ValueStatus.ZERO),
        ("", None, ValueStatus.MISSING),
        ("   ", None, ValueStatus.MISSING),
        ("abc", None, ValueStatus.INVALID),
        ("NaN", None, ValueStatus.INVALID),
        ("Infinity", None, ValueStatus.INVALID),
        ("-150", Decimal(-150), ValueStatus.NEGATIVE),
        (" 125.5 ", Decimal("125.5"), ValueStatus.REPORTED),
    ],
)
def test_parse_value(
    raw,
    expected_value,
    expected_status,
):
    result = parse_value(raw)

    assert result.value == expected_value
    assert result.status == expected_status
    assert result.raw_value == raw


def test_decimal_precision():
    first = parse_value("0.1")
    second = parse_value("0.2")

    assert first.value + second.value == Decimal("0.3")


def test_missing_is_not_zero():
    missing = parse_value("")
    zero = parse_value("0")

    assert missing.value is None
    assert zero.value == Decimal(0)
    assert missing.status != zero.status
