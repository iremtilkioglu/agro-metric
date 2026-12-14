
"""Parse TÜİK MEDAS agricultural CSV exports."""

import re
from pathlib import Path

import pandas as pd

PROVINCE_PATTERN = re.compile(r"^(.+)-(\d{1,2})$")

EXPECTED_PROVINCE_CODES = {
    f"{number:02d}"
    for number in range(1, 82)
}


def read_raw_csv(file_path: Path) -> pd.DataFrame:
    """Read a raw MEDAS CSV without modifying its values."""

    return pd.read_csv(
        file_path,
        sep="|",
        encoding="utf-8-sig",
        header=None,
        dtype=str,
        keep_default_na=False,
    ).fillna("")


def extract_provinces(
    raw: pd.DataFrame,
) -> dict[int, str]:
    """Extract and validate province identifiers."""

    provinces = {}

    for column in raw.columns[3:]:
        header = str(raw.iloc[1, column]).strip()

        if not header:
            if raw[column].str.strip().ne("").any():
                raise ValueError(
                    f"Unexpected unnamed column: {column}"
                )
            continue

        match = PROVINCE_PATTERN.fullmatch(header)

        if not match:
            raise ValueError(
                f"Invalid province header: {header}"
            )

        province_code = match.group(2).zfill(2)

        if province_code in provinces.values():
            raise ValueError(
                f"Duplicate province code: {province_code}"
            )

        provinces[column] = province_code

    actual_codes = set(provinces.values())

    if actual_codes != EXPECTED_PROVINCE_CODES:
        missing = EXPECTED_PROVINCE_CODES - actual_codes
        unexpected = actual_codes - EXPECTED_PROVINCE_CODES

        raise ValueError(
            f"Invalid province coverage. "
            f"Missing: {sorted(missing)}. "
            f"Unexpected: {sorted(unexpected)}"
        )

    return provinces


def parse_medas_csv(file_path: Path) -> pd.DataFrame:
    """Convert a MEDAS export into a structured wide table."""

    raw = read_raw_csv(file_path)

    if len(raw) < 5:
        raise ValueError(
            f"Unexpected CSV structure: {file_path.name}"
        )

    if (
        raw.iloc[0, 3] != "Sütunlar"
        or raw.iloc[1, 0] != "Satırlar"
    ):
        raise ValueError(
            f"Unexpected report headers: {file_path.name}"
        )

    provinces = extract_provinces(raw)

    selected_columns = [0, 1, 2, *provinces.keys()]

    data = raw.iloc[4:][selected_columns].copy()

    data.columns = [
        "dataset_name",
        "breakdown",
        "year",
        *provinces.values(),
    ]

    # Remove completely empty presentation rows.
    empty_rows = data.apply(
        lambda row: row.str.strip().eq("").all(),
        axis=1,
    )

    data = data.loc[~empty_rows].copy()

    # Restore repeated report identifiers.
    metadata_columns = ["dataset_name", "breakdown"]

    for column in metadata_columns:
        data[column] = (
            data[column]
            .str.strip()
            .replace("", pd.NA)
            .ffill()
        )

    if data[metadata_columns].isna().any().any():
        raise ValueError(
            f"Missing report identifiers: {file_path.name}"
        )

    # Validate the year before converting its type.
    years = data["year"].str.strip()

    valid_years = years.str.fullmatch(
        r"\d{4}", na=False
    )

    if not valid_years.all():
        raise ValueError(
            f"Invalid year values: {file_path.name}"
        )

    data["year"] = years.astype(int)

    if not data["year"].between(2016, 2025).all():
        raise ValueError(
            f"Year outside project scope: {file_path.name}"
        )

    duplicate_keys = [
        "dataset_name",
        "breakdown",
        "year",
    ]

    if data.duplicated(subset=duplicate_keys).any():
        raise ValueError(
            f"Duplicate observations: {file_path.name}"
        )

    return data.reset_index(drop=True)
