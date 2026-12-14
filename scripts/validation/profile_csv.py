
"""Inspect agricultural CSV structures before normalization."""

from pathlib import Path

import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[2]
AGRICULTURE_DIR = PROJECT_ROOT / "data" / "raw" / "agriculture"

SAMPLE_FILES = [
    "cereals/tahillar_2025.csv",
    "fruits/meyveler_2025.csv",
    "vegetables/sebzeler_2016_2020.csv",
    "vegetables/sebzeler_2021_2025.csv",
    "land/tarim_alani_2016_2025.csv",
    "land/toplam_tarim_alani_2016_2025.csv",
]


def inspect_csv(file_path: Path) -> None:
    """Inspect the raw structure of a CSV dataset."""

    df = pd.read_csv(
        file_path,
        sep="|",
        encoding="utf-8-sig",
        header=None,
        dtype=str,
        keep_default_na=False,
    )

    print("\n" + "=" * 70)
    print(f"FILE: {file_path.name}")
    print("=" * 70)

    print(f"Rows: {df.shape[0]}")
    print(f"Columns: {df.shape[1]}")

    print("\nHEADER STRUCTURE:")

    for row_index in range(min(5, len(df))):
        print(f"Row {row_index}: {df.iloc[row_index, :6].tolist()}")

    print("\nLAST 3 ROWS:")

    for row_index in range(max(0, len(df) - 3), len(df)):
        print(f"Row {row_index}: {df.iloc[row_index, :6].tolist()}")

    print("\nCOLUMN SAMPLE:")

    for column_index in range(min(8, df.shape[1])):
        print(
            f"Column {column_index}: "
            f"{df.iloc[:6, column_index].tolist()}"
        )

    empty_columns = [
        int(column)
        for column in df.columns
        if df[column].str.strip().eq("").all()
    ]

    print(f"\nCompletely empty columns: {empty_columns}")

    empty_rows = df.apply(
        lambda row: row.str.strip().eq("").all(),
        axis=1,
    )

    print(f"Completely empty rows: {int(empty_rows.sum())}")
    print(f"Empty row indices: {df.index[empty_rows].tolist()}")


def main() -> None:
    """Inspect representative files from each dataset group."""

    print("AGRO METRIC — CSV STRUCTURE PROFILING")

    for relative_path in SAMPLE_FILES:
        file_path = AGRICULTURE_DIR / relative_path
        inspect_csv(file_path)


if __name__ == "__main__":
    main()
