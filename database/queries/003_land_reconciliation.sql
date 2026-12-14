
-- Agro Metric
-- Query: 003
-- Description: Agricultural land reconciliation

WITH land_components AS (
    SELECT
        province_code,
        year,
        SUM(value) AS calculated_total,
        COUNT(value) AS component_count

    FROM vw_agricultural_observations

    WHERE indicator_code IN (
        'field_crop_area',
        'fruit_crop_area',
        'vegetable_area',
        'fallow_area',
        'ornamental_area'
    )
        AND unit_code = 'da'

    GROUP BY province_code, year
),

official_totals AS (
    SELECT
        province_code,
        year,
        value AS official_total

    FROM vw_agricultural_observations

    WHERE indicator_code = 'total_agricultural_area'
        AND unit_code = 'da'
),

reconciliation AS (
    SELECT
        province_code,
        year,
        calculated_total,
        official_total,
        component_count,

        calculated_total - official_total AS difference,

        CASE
            WHEN component_count IS DISTINCT FROM 5
                OR official_total IS NULL
                OR calculated_total IS NULL
                THEN 'INCOMPLETE'

            WHEN calculated_total = official_total
                THEN 'MATCH'

            ELSE 'MISMATCH'
        END AS status

    FROM land_components

    FULL OUTER JOIN official_totals
        USING (province_code, year)
)

SELECT
    COUNT(*) AS total_checks,

    COUNT(*) FILTER (
        WHERE status = 'MATCH'
    ) AS matched,

    COUNT(*) FILTER (
        WHERE status = 'MISMATCH'
    ) AS mismatched,

    COUNT(*) FILTER (
        WHERE status = 'INCOMPLETE'
    ) AS incomplete,

    MAX(ABS(difference)) AS max_difference_da,

    CASE
        WHEN COUNT(*) = 810
            AND COUNT(*) FILTER (
                WHERE status = 'MATCH'
            ) = 810
            THEN 'PASS'
        ELSE 'FAIL'
    END AS validation_status

FROM reconciliation;
