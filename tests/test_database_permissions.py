"""Verify restricted API database privileges."""

import os

import psycopg
import pytest
from psycopg.errors import InsufficientPrivilege

from backend.app.core.database import create_pool

pytestmark = pytest.mark.integration


@pytest.fixture
def reader_connection():
    """Connect exclusively to the isolated test database."""

    if (
        os.getenv("POSTGRES_DB") != "agro_metric_test"
        or os.getenv("DB_HOST") != "127.0.0.1"
        or os.getenv("DB_PORT") != "5434"
        or os.getenv("API_DB_USER") != "agro_metric_reader"
    ):
        pytest.fail("Permission tests require the isolated reader database")

    with psycopg.connect(
        host=os.environ["DB_HOST"],
        port=int(os.environ["DB_PORT"]),
        dbname=os.environ["POSTGRES_DB"],
        user=os.environ["API_DB_USER"],
        password=os.environ["API_DB_PASSWORD"],
        connect_timeout=5,
        autocommit=True,
    ) as conn:
        assert conn.execute(
            "SELECT current_database(), current_user"
        ).fetchone() == (
            "agro_metric_test",
            "agro_metric_reader",
        )

        yield conn


def test_api_pool_uses_restricted_role(reader_connection):
    pool = create_pool()

    try:
        pool.open(wait=True, timeout=10)

        with pool.connection() as conn:
            assert conn.execute(
                "SELECT current_user"
            ).fetchone()[0] == "agro_metric_reader"

            assert conn.execute(
                "SHOW transaction_read_only"
            ).fetchone()[0] == "on"
    finally:
        pool.close()


def test_reader_has_no_administrative_privileges(reader_connection):
    result = reader_connection.execute(
        """
        SELECT
            rolsuper,
            rolcreatedb,
            rolcreaterole,
            rolreplication,
            rolbypassrls,
            rolinherit
        FROM pg_roles
        WHERE rolname = current_user
        """
    ).fetchone()

    assert result == (False,) * 6


def test_reader_has_no_role_memberships(reader_connection):
    count = reader_connection.execute(
        """
        SELECT COUNT(*)
        FROM pg_auth_members
        WHERE member = (
            SELECT oid
            FROM pg_roles
            WHERE rolname = current_user
        )
        """
    ).fetchone()[0]

    assert count == 0


def test_reader_defaults_to_read_only(reader_connection):
    assert reader_connection.execute(
        "SHOW transaction_read_only"
    ).fetchone()[0] == "on"


@pytest.mark.parametrize(
    "statement",
    [
        "SELECT COUNT(*) FROM public.observations",
        "SELECT COUNT(*) FROM public.provinces",
        "SELECT COUNT(*) FROM public.crops",
        "SELECT COUNT(*) FROM public.crop_categories",
        "SELECT COUNT(*) FROM public.indicators",
        "SELECT COUNT(*) FROM public.units",
        "SELECT COUNT(*) FROM public.vw_agricultural_observations",
        "SELECT COUNT(*) FROM public.vw_province_geometries",
    ],
)
def test_reader_can_access_required_data(reader_connection, statement):
    assert reader_connection.execute(statement).fetchone()[0] >= 0


@pytest.mark.parametrize(
    "statement",
    [
        "INSERT INTO public.observations DEFAULT VALUES",
        "UPDATE public.observations SET value = value WHERE FALSE",
        "DELETE FROM public.observations WHERE FALSE",
        "TRUNCATE TABLE public.observations",
        "CREATE TABLE public.permission_probe (id integer)",
        "CREATE TEMP TABLE permission_probe (id integer)",
        "CREATE SCHEMA permission_probe",
        "SELECT * FROM public.data_sources",
        "SELECT * FROM public.source_files",
        "SELECT * FROM public.etl_runs",
        "SELECT * FROM public.vw_data_coverage",
        "SELECT * FROM public.vw_national_production",
        "SELECT nextval('public.observations_observation_id_seq')",
    ],
)
def test_reader_cannot_exceed_granted_permissions(
    reader_connection,
    statement,
):
    reader_connection.execute("BEGIN READ WRITE")

    try:
        assert reader_connection.execute(
            "SHOW transaction_read_only"
        ).fetchone()[0] == "off"

        with pytest.raises(InsufficientPrivilege):
            reader_connection.execute(statement)
    finally:
        reader_connection.execute("ROLLBACK")
