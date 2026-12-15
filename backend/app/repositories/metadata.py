
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from backend.app.schemas.metadata import (
    CategoryResponse,
    CropResponse,
    IndicatorResponse,
    ProvinceResponse,
)


def fetch_provinces(
    pool: ConnectionPool,
) -> list[ProvinceResponse]:
    """Fetch province metadata from PostgreSQL."""

    with (
        pool.connection() as conn,
        conn.cursor(row_factory=dict_row) as cursor,
    ):
        cursor.execute(
            """
            SELECT
                province_code,
                province_name
            FROM provinces
            ORDER BY province_code
            """
        )

        rows = cursor.fetchall()

    return [
        ProvinceResponse.model_validate(row)
        for row in rows
    ]

def fetch_province_by_code(
    pool: ConnectionPool,
    province_code: str,
) -> ProvinceResponse | None:
    """Fetch a single province by its unique code."""

    query = """
        SELECT
            province_code,
            province_name
        FROM provinces
        WHERE province_code = %s
    """

    with (
        pool.connection() as conn,
        conn.cursor(row_factory=dict_row) as cursor,
    ):
        cursor.execute(query, (province_code,))
        row = cursor.fetchone()

    if row is None:
        return None

    return ProvinceResponse.model_validate(row)


def fetch_crops(
    pool: ConnectionPool,
    category: str | None = None,
) -> list[CropResponse]:
    """Fetch crops with optional category filtering."""

    query = """
        SELECT
            c.crop_code,
            c.crop_name,
            cc.category_code,
            cc.category_name
        FROM crops AS c
        JOIN crop_categories AS cc
            ON c.category_id = cc.category_id
    """

    params = []

    if category is not None:
        query += " WHERE cc.category_code = %s"
        params.append(category)

    query += " ORDER BY c.crop_name, c.crop_code"

    with (
        pool.connection() as conn,
        conn.cursor(row_factory=dict_row) as cursor,
    ):
        cursor.execute(query, params)
        rows = cursor.fetchall()

    return [
        CropResponse.model_validate(row)
        for row in rows
    ]

def fetch_categories(
    pool: ConnectionPool,
) -> list[CategoryResponse]:
    """Fetch agricultural categories."""

    with (
        pool.connection() as conn,
        conn.cursor(row_factory=dict_row) as cursor,
    ):
        cursor.execute(
            """
            SELECT category_code, category_name
            FROM crop_categories
            ORDER BY category_code
            """
        )

        rows = cursor.fetchall()

    return [
        CategoryResponse.model_validate(row)
        for row in rows
    ]


def fetch_indicators(
    pool: ConnectionPool,
) -> list[IndicatorResponse]:
    """Fetch agricultural indicators and measurement units."""

    with (
        pool.connection() as conn,
        conn.cursor(row_factory=dict_row) as cursor,
    ):
        cursor.execute(
            """
            SELECT
                i.indicator_code,
                i.indicator_name,
                u.unit_code,
                u.unit_name,
                i.requires_crop
            FROM indicators AS i
            JOIN units AS u
                ON i.unit_id = u.unit_id
            ORDER BY i.indicator_code
            """
        )

        rows = cursor.fetchall()

    return [
        IndicatorResponse.model_validate(row)
        for row in rows
    ]


def fetch_years(pool: ConnectionPool) -> list[int]:
    """Fetch available observation years."""

    with pool.connection() as conn:
        rows = conn.execute(
            """
            SELECT DISTINCT year
            FROM observations
            ORDER BY year DESC
            """
        ).fetchall()

    return [row[0] for row in rows]


def fetch_crop_by_code(
    pool: ConnectionPool,
    crop_code: str,
) -> CropResponse | None:
    """Fetch a single crop by its unique code."""

    query = """
        SELECT
            c.crop_code,
            c.crop_name,
            cc.category_code,
            cc.category_name

        FROM crops AS c

        JOIN crop_categories AS cc
            ON c.category_id = cc.category_id

        WHERE c.crop_code = %s
    """

    with (
        pool.connection() as conn,
        conn.cursor(row_factory=dict_row) as cursor,
    ):
        cursor.execute(query, (crop_code,))
        row = cursor.fetchone()

    if row is None:
        return None

    return CropResponse.model_validate(row)
