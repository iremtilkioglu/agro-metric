
-- Agro Metric
-- Query: 002
-- Description: National agricultural land trend

WITH annual_land AS (
    SELECT
        year,
        SUM(value) AS total_area_da,
        COUNT(value) AS province_count

    FROM vw_agricultural_observations

    WHERE indicator_code = 'total_agricultural_area'
        AND unit_code = 'da'

    GROUP BY year
)

SELECT
    year,
    total_area_da,

    ROUND(
        total_area_da / 10,
        2
    ) AS total_area_hectares,

    province_count,

    ROUND(
        100.0 * (
            total_area_da
            - LAG(total_area_da) OVER (ORDER BY year)
        )
        / NULLIF(
            LAG(total_area_da) OVER (ORDER BY year),
            0
        ),
        2
    ) AS annual_change_pct

FROM annual_land

ORDER BY year;
