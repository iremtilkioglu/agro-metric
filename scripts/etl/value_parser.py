
"""Parse and validate numerical agricultural observations."""

from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from enum import StrEnum


class ValueStatus(StrEnum):
    """Supported observation statuses."""

    REPORTED = "REPORTED"
    ZERO = "ZERO"
    MISSING = "MISSING"
    INVALID = "INVALID"
    NEGATIVE = "NEGATIVE"


@dataclass(frozen=True)
class ParsedValue:
    """Represent a parsed agricultural observation."""

    raw_value: str
    value: Decimal | None
    status: ValueStatus
    error: str | None = None


def parse_value(raw_value: str) -> ParsedValue:
    """Parse a source value without losing its original meaning."""

    cleaned = raw_value.strip()

    if not cleaned:
        return ParsedValue(
            raw_value=raw_value,
            value=None,
            status=ValueStatus.MISSING,
        )

    try:
        value = Decimal(cleaned)

    except InvalidOperation:
        return ParsedValue(
            raw_value=raw_value,
            value=None,
            status=ValueStatus.INVALID,
            error="Invalid numerical format",
        )

    if not value.is_finite():
        return ParsedValue(
            raw_value=raw_value,
            value=None,
            status=ValueStatus.INVALID,
            error="Non-finite numerical value",
        )

    if value < 0:
        return ParsedValue(
            raw_value=raw_value,
            value=value,
            status=ValueStatus.NEGATIVE,
            error="Negative agricultural observation",
        )

    if value == 0:
        return ParsedValue(
            raw_value=raw_value,
            value=value,
            status=ValueStatus.ZERO,
        )

    return ParsedValue(
        raw_value=raw_value,
        value=value,
        status=ValueStatus.REPORTED,
    )
