
from collections import Counter
from time import perf_counter

from psycopg.types.json import Jsonb

from scripts.db.connection import get_connection
from scripts.etl.load_sources import (
    PROJECT_ROOT,
    calculate_sha256,
    discover_source_files,
)
from scripts.etl.normalizer import normalize_dataset
from scripts.etl.value_parser import parse_value

EXPECTED_OBSERVATIONS = 624_753

EXPECTED_STATUSES = {
    "REPORTED": 253_285,
    "ZERO": 14_066,
    "MISSING": 357_402,
}

PIPELINE_NAME = "agricultural_observations"
PIPELINE_VERSION = "1.0.0"

COPY_SQL = """
    COPY observations (
        province_code,
        crop_id,
        indicator_id,
        file_id,
        run_id,
        year,
        value,
        value_status,
        raw_value,
        original_breakdown
    )
    FROM STDIN
"""


def create_etl_run() -> int:
    """Register a new ETL execution."""

    with get_connection() as conn:
        result = conn.execute(
            """
            INSERT INTO etl_runs (
                pipeline_name,
                pipeline_version,
                status
            )
            VALUES (%s, %s, 'RUNNING')
            RETURNING run_id
            """,
            (PIPELINE_NAME, PIPELINE_VERSION),
        ).fetchone()

        if result is None:
            raise RuntimeError("Unable to create ETL run")

        return result[0]


def mark_run_failed(
    run_id: int,
    records_read: int,
    error: Exception,
) -> None:
    """Record a failed execution after rollback."""

    with get_connection() as conn:
        conn.execute(
            """
            UPDATE etl_runs
            SET
                status = 'FAILED',
                completed_at = clock_timestamp(),
                records_read = %s,
                records_inserted = 0,
                error_message = %s
            WHERE run_id = %s
            """,
            (
                records_read,
                str(error)[:2000],
                run_id,
            ),
        )


def load_observations() -> None:
    """Load agricultural observations as one atomic transaction."""

    started = perf_counter()

    records_read = 0
    records_written = 0
    status_counts: Counter[str] = Counter()

    run_id = create_etl_run()

    print(f"ETL run started: {run_id}")

    try:
        with get_connection() as conn, conn.cursor() as cursor:
            cursor.execute(
                "LOCK TABLE observations IN SHARE ROW EXCLUSIVE MODE"
            )

            cursor.execute("SELECT COUNT(*) FROM observations")

            if cursor.fetchone()[0] != 0:
                raise ValueError(
                    "Observations table is not empty. "
                    "Snapshot replacement is not enabled."
                )

            cursor.execute(
                "SELECT crop_code, crop_id FROM crops"
            )

            crop_ids = dict(cursor.fetchall())

            cursor.execute(
                """
                SELECT
                    i.indicator_code,
                    i.indicator_id,
                    u.unit_code,
                    i.requires_crop
                FROM indicators AS i
                JOIN units AS u
                    ON i.unit_id = u.unit_id
                """
            )

            indicators = {
                code: (indicator_id, unit, requires_crop)
                for code, indicator_id, unit, requires_crop
                in cursor.fetchall()
            }

            cursor.execute(
                """
                SELECT relative_path, sha256, file_id
                FROM source_files
                """
            )

            source_ids = {
                (path, fingerprint): file_id
                for path, fingerprint, file_id
                in cursor.fetchall()
            }

            for file_path, category, _ in discover_source_files():
                if category == "geo":
                    continue

                relative_path = file_path.relative_to(
                    PROJECT_ROOT
                ).as_posix()

                fingerprint = calculate_sha256(file_path)

                file_id = source_ids[
                    (relative_path, fingerprint)
                ]

                dataset = normalize_dataset(file_path)

                if calculate_sha256(file_path) != fingerprint:
                    raise ValueError(
                        f"Source changed during reading: {relative_path}"
                    )

                file_count = 0

                with cursor.copy(COPY_SQL) as copy:
                    for row in dataset.itertuples(index=False):
                        records_read += 1

                        parsed = parse_value(row.raw_value)

                        status = parsed.status.value

                        if status not in EXPECTED_STATUSES:
                            raise ValueError(
                                f"Invalid observation in {file_path.name}: "
                                f"{row.raw_value!r}"
                            )

                        indicator_id, unit, requires_crop = (
                            indicators[row.indicator_code]
                        )

                        has_crop = (
                            isinstance(row.crop_code, str)
                            and bool(row.crop_code.strip())
                        )

                        if has_crop != requires_crop:
                            raise ValueError(
                                f"Crop applicability mismatch: "
                                f"{row.indicator_code}"
                            )

                        if row.unit != unit:
                            raise ValueError(
                                f"Unit mismatch: {row.indicator_code}"
                            )

                        crop_id = (
                            crop_ids[row.crop_code]
                            if has_crop
                            else None
                        )

                        copy.write_row(
                            (
                                row.province_code,
                                crop_id,
                                indicator_id,
                                file_id,
                                run_id,
                                int(row.year),
                                parsed.value,
                                status,
                                row.raw_value,
                                row.original_breakdown,
                            )
                        )

                        status_counts[status] += 1
                        file_count += 1

                records_written += file_count

                print(
                    f"Copied: {file_path.name} | "
                    f"{file_count:,} observations"
                )

            cursor.execute(
                "SELECT COUNT(*) FROM observations"
            )

            database_count = cursor.fetchone()[0]

            if database_count != EXPECTED_OBSERVATIONS:
                raise ValueError(
                    f"Database count mismatch: {database_count}"
                )

            if records_written != EXPECTED_OBSERVATIONS:
                raise ValueError("Written observation count mismatch")

            if dict(status_counts) != EXPECTED_STATUSES:
                raise ValueError("Observation status count mismatch")

            cursor.execute(
                """
                SELECT value_status, COUNT(*)
                FROM observations
                GROUP BY value_status
                """
            )

            database_statuses = dict(cursor.fetchall())

            if database_statuses != EXPECTED_STATUSES:
                raise ValueError("Database status reconciliation failed")

            cursor.execute(
                """
                UPDATE etl_runs
                SET
                    status = 'SUCCESS',
                    completed_at = clock_timestamp(),
                    records_read = %s,
                    records_inserted = %s,
                    records_rejected = 0,
                    metadata = %s
                WHERE run_id = %s
                """,
                (
                    records_read,
                    records_written,
                    Jsonb({
                        "status_counts": dict(status_counts),
                        "source_files": 24,
                        "load_strategy": "COPY",
                    }),
                    run_id,
                ),
            )

    except Exception as error:
        mark_run_failed(run_id, records_read, error)
        raise

    elapsed = perf_counter() - started

    print("\nObservation loading completed.")
    print(f"ETL run: {run_id}")
    print("Status: SUCCESS")
    print(f"Records read: {records_read:,}")
    print(f"Records inserted: {records_written:,}")

    for status, count in status_counts.items():
        print(f"{status}: {count:,}")

    print(f"Elapsed seconds: {elapsed:.2f}")


if __name__ == "__main__":
    load_observations()
