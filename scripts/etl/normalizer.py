
"""Normalize agricultural datasets into long-format observations."""

from dataclasses import asdict
from pathlib import Path

import pandas as pd

from scripts.etl.csv_parser import parse_medas_csv
from scripts.etl.metadata_parser import parse_metadata


def normalize_dataset(file_path: Path) -> pd.DataFrame:
    """Convert a MEDAS dataset into province-level observations."""

    wide_data = parse_medas_csv(file_path)

    metadata_records = [
        asdict(
            parse_metadata(
                row.dataset_name,
                row.breakdown,
            )
        )
        for row in wide_data.itertuples(index=False)
    ]

    metadata = pd.DataFrame(metadata_records)

    enriched_data = pd.concat(
        [
            wide_data.reset_index(drop=True),
            metadata.reset_index(drop=True),
        ],
        axis=1,
    )

    province_columns = [
        column
        for column in wide_data.columns
        if column.isdigit() and len(column) == 2
    ]

    identifier_columns = [
        "dataset_name",
        "year",
        "indicator_code",
        "indicator_name",
        "crop_code",
        "crop_name",
        "unit",
        "original_unit",
        "original_breakdown",
    ]

    long_data = enriched_data.melt(
        id_vars=identifier_columns,
        value_vars=province_columns,
        var_name="province_code",
        value_name="raw_value",
    )

    long_data["source_file"] = file_path.name

    expected_rows = len(wide_data) * len(province_columns)

    if len(long_data) != expected_rows:
        raise ValueError(
            f"Unexpected observation count: {file_path.name}. "
            f"Expected {expected_rows}, got {len(long_data)}."
        )

    output_columns = [
        "dataset_name",
        "province_code",
        "year",
        "crop_code",
        "crop_name",
        "indicator_code",
        "indicator_name",
        "unit",
        "raw_value",
        "original_unit",
        "original_breakdown",
        "source_file",
    ]

    return long_data[output_columns].reset_index(drop=True)
