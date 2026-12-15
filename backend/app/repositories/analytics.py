
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from backend.app.schemas.analytics import (
    AnalyticsOverviewResponse,
    LandTrendPoint,
    ProductionTrendPoint,
)


def fetch_overview(
    pool: ConnectionPool,
) -> AnalyticsOverviewResponse:
    """Fetch agricultural dataset overview statistics."""

    query = """
        WITH observation_stats AS (
            SELECT
                MIN(year) AS year_start,
                MAX(year) AS year_end,
                COUNT(*) AS total_observations,
                COUNT(*) FILTER (
                    WHERE value_status = 'REPORTED'
                ) AS reported_observations,
                COUNT(*) FILTER (
                    WHERE value_status = 'ZERO'
                ) AS zero_observations,
                COUNT(*) FILTER (
                    WHERE value_status = 'MISSING'
                ) AS missing_observations,
                COUNT(value) AS valid_numeric_observations
            FROM observations
        )
        SELECT
            (SELECT COUNT(*) FROM provinces) AS province_count,
            (SELECT COUNT(*) FROM crops) AS crop_count,
            (SELECT COUNT(*) FROM crop_categories) AS category_count,
            (SELECT COUNT(*) FROM indicators) AS indicator_count,
            stats.*,
            ROUND(
                100.0 * stats.valid_numeric_observations
                / NULLIF(stats.total_observations, 0),
                2
            ) AS coverage_percentage
        FROM observation_stats AS stats
    """

    with (
        pool.connection() as conn,
        conn.cursor(row_factory=dict_row) as cursor,
    ):
        cursor.execute(query)
        row = cursor.fetchone()

    return AnalyticsOverviewResponse.model_validate(row)

def fetch_land_trend(
    pool: ConnectionPool,
    year_start: int,
    year_end: int,
    province_code: str | None = None,
) -> list[LandTrendPoint]:
    """Fetch annual agricultural land statistics."""

    query = """
        WITH requested_years AS (
            SELECT generate_series(
                %(year_start)s::integer,
                %(year_end)s::integer
            ) AS year
        ),
        annual_land AS (
            SELECT
                year,
                SUM(value) AS total_area_da,
                COUNT(value) AS provinces_with_numeric_data
            FROM vw_agricultural_observations
            WHERE indicator_code = 'total_agricultural_area'
                AND unit_code = 'da'
                AND year BETWEEN %(year_start)s AND %(year_end)s
                AND (
                    %(province_code)s::varchar IS NULL
                    OR province_code = %(province_code)s
                )
            GROUP BY year
        ),
        annual_coverage AS (
            SELECT
                y.year,
                a.total_area_da,
                COALESCE(
                    a.provinces_with_numeric_data, 0
                ) AS provinces_with_numeric_data,
                %(expected_count)s AS expected_province_count
            FROM requested_years AS y
            LEFT JOIN annual_land AS a
                ON y.year = a.year
        ),
        annual_metrics AS (
            SELECT
                *,
                provinces_with_numeric_data
                    = expected_province_count
                    AS is_complete_coverage
            FROM annual_coverage
        ),
        annual_comparison AS (
            SELECT
                *,
                LAG(total_area_da) OVER (
                    ORDER BY year
                ) AS previous_area_da,
                LAG(is_complete_coverage) OVER (
                    ORDER BY year
                ) AS previous_complete_coverage
            FROM annual_metrics
        )
        SELECT
            year,
            total_area_da,
            ROUND(
                total_area_da / 10, 2
            ) AS total_area_hectares,
            provinces_with_numeric_data,
            expected_province_count,
            ROUND(
                100.0 * provinces_with_numeric_data
                / expected_province_count,
                2
            ) AS coverage_percentage,
            is_complete_coverage,
            CASE
                WHEN is_complete_coverage
                    AND previous_complete_coverage
                THEN ROUND(
                    100.0 * (
                        total_area_da - previous_area_da
                    ) / NULLIF(previous_area_da, 0),
                    2
                )
                ELSE NULL
            END AS annual_change_pct
        FROM annual_comparison
        ORDER BY year
    """

    params = {
        "year_start": year_start,
        "year_end": year_end,
        "province_code": province_code,
        "expected_count": 1 if province_code else 81,
    }

    with (
        pool.connection() as conn,
        conn.cursor(row_factory=dict_row) as cursor,
    ):
        cursor.execute(query, params)
        rows = cursor.fetchall()

    return [
        LandTrendPoint.model_validate(row)
        for row in rows
    ]


def fetch_production_trend(
    pool: ConnectionPool,
    crop_code: str,
    year_start: int,
    year_end: int,
    province_code: str | None = None,
) -> list[ProductionTrendPoint]:
    """Fetch annual crop production and data coverage."""

    query = """
        WITH requested_years AS (
            SELECT generate_series(
                %(year_start)s::integer,
                %(year_end)s::integer
            ) AS year
        ),

        annual_production AS (
            SELECT
                year,
                SUM(value) AS reported_production_tonnes,

                COUNT(*) AS observation_count,

                COUNT(*) FILTER (
                    WHERE value_status = 'REPORTED'
                ) AS reported_count,

                COUNT(*) FILTER (
                    WHERE value_status = 'ZERO'
                ) AS zero_count,

                COUNT(*) FILTER (
                    WHERE value_status = 'MISSING'
                ) AS missing_count,

                COUNT(value) AS provinces_with_numeric_data

            FROM vw_agricultural_observations

            WHERE indicator_code = 'production'
                AND unit_code = 't'
                AND crop_code = %(crop_code)s
                AND year BETWEEN
                    %(year_start)s AND %(year_end)s
                AND (
                    %(province_code)s::varchar IS NULL
                    OR province_code = %(province_code)s
                )

            GROUP BY year
        ),

        annual_coverage AS (
            SELECT
                y.year,
                p.reported_production_tonnes,

                COALESCE(p.reported_count, 0)
                    AS reported_count,

                COALESCE(p.zero_count, 0)
                    AS zero_count,

                COALESCE(p.missing_count, 0)
                    AS missing_count,

                %(expected_count)s
                    - COALESCE(p.observation_count, 0)
                    AS absent_count,

                COALESCE(p.provinces_with_numeric_data, 0)
                    AS provinces_with_numeric_data,

                %(expected_count)s::integer
                    AS expected_province_count

            FROM requested_years AS y

            LEFT JOIN annual_production AS p
                ON y.year = p.year
        ),

        annual_metrics AS (
            SELECT
                *,

                ROUND(
                    100.0 * provinces_with_numeric_data
                    / expected_province_count,
                    2
                ) AS coverage_percentage,

                provinces_with_numeric_data
                    = expected_province_count
                    AS is_complete_coverage

            FROM annual_coverage
        ),

        annual_comparison AS (
            SELECT
                *,

                LAG(reported_production_tonnes)
                    OVER (ORDER BY year)
                    AS previous_production,

                LAG(is_complete_coverage)
                    OVER (ORDER BY year)
                    AS previous_complete_coverage

            FROM annual_metrics
        )

        SELECT
            year,
            reported_production_tonnes,
            reported_count,
            zero_count,
            missing_count,
            absent_count,
            provinces_with_numeric_data,
            expected_province_count,
            coverage_percentage,
            is_complete_coverage,

            CASE
                WHEN is_complete_coverage
                    AND previous_complete_coverage
                THEN ROUND(
                    100.0 * (
                        reported_production_tonnes
                        - previous_production
                    )
                    / NULLIF(previous_production, 0),
                    2
                )
                ELSE NULL
            END AS annual_change_pct

        FROM annual_comparison

        ORDER BY year
    """

    params = {
        "crop_code": crop_code,
        "year_start": year_start,
        "year_end": year_end,
        "province_code": province_code,
        "expected_count": 1 if province_code is not None else 81,
    }

    with (
        pool.connection() as conn,
        conn.cursor(row_factory=dict_row) as cursor,
    ):
        cursor.execute(query, params)
        rows = cursor.fetchall()

    return [
        ProductionTrendPoint.model_validate(row)
        for row in rows
    ]
