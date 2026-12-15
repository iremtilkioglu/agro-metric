
import pytest
from psycopg import errors

from scripts.db.connection import get_connection


@pytest.fixture
def db_connection():
    """Provide a database connection with rollback isolation."""

    conn = get_connection()

    try:
        yield conn
    finally:
        conn.rollback()
        conn.close()


@pytest.fixture
def sample_observation(db_connection):
    """Read an existing valid agricultural observation."""

    row = db_connection.execute(
        """
        SELECT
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
        FROM observations
        WHERE crop_id IS NOT NULL
            AND value_status = 'REPORTED'
        ORDER BY observation_id
        LIMIT 1
        """
    ).fetchone()

    assert row is not None

    columns = (
        "province_code",
        "crop_id",
        "indicator_id",
        "file_id",
        "run_id",
        "year",
        "value",
        "value_status",
        "raw_value",
        "original_breakdown",
    )

    return dict(zip(columns, row, strict=True))


def insert_observation(conn, observation):
    """Attempt to insert an observation."""

    conn.execute(
        """
        INSERT INTO observations (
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
        VALUES (
            %(province_code)s,
            %(crop_id)s,
            %(indicator_id)s,
            %(file_id)s,
            %(run_id)s,
            %(year)s,
            %(value)s,
            %(value_status)s,
            %(raw_value)s,
            %(original_breakdown)s
        )
        """,
        observation,
    )


@pytest.mark.parametrize(
    ("changes", "expected_error"),
    [
        (
            {},
            errors.UniqueViolation,
        ),
        (
            {"value": -100},
            errors.CheckViolation,
        ),
        (
            {"province_code": "99"},
            errors.ForeignKeyViolation,
        ),
        (
            {"year": 2026},
            errors.CheckViolation,
        ),
        (
            {"value_status": "MISSING", "value": 100},
            errors.CheckViolation,
        ),
        (
            {"value_status": "REPORTED", "value": None},
            errors.CheckViolation,
        ),
        (
            {"value_status": "ZERO", "value": 100},
            errors.CheckViolation,
        ),
        (
            {"crop_id": None},
            errors.RaiseException,
        ),
        (
            {"value": "Infinity"},
            errors.CheckViolation,
        ),
    ],
)
def test_invalid_observations(
    db_connection,
    sample_observation,
    changes,
    expected_error,
):
    observation = sample_observation | changes

    with pytest.raises(expected_error), db_connection.transaction():
        insert_observation(db_connection, observation)


def test_observation_count(db_connection):
    result = db_connection.execute(
        "SELECT COUNT(*) FROM observations"
    ).fetchone()

    assert result[0] == 624_753


def test_province_geometries(db_connection):
    result = db_connection.execute(
        """
        SELECT COUNT(*)
        FROM provinces
        WHERE ST_IsValid(geom)
            AND NOT ST_IsEmpty(geom)
            AND ST_SRID(geom) = 4326
            AND ST_GeometryType(geom) = 'ST_MultiPolygon'
        """
    ).fetchone()

    assert result[0] == 81


def test_successful_etl_run(db_connection):
    result = db_connection.execute(
        """
        SELECT COUNT(*)
        FROM etl_runs
        WHERE status = 'SUCCESS'
            AND records_read = 624753
            AND records_inserted = 624753
            AND records_rejected = 0
        """
    ).fetchone()

    assert result[0] >= 1


pytestmark = pytest.mark.dataset
