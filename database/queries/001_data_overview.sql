
-- Agro Metric
-- Query: 001
-- Description: Dataset overview and annual coverage

SELECT
    year,

    COUNT(*) AS total_observations,

    COUNT(*) FILTER (
        WHERE value_status = 'REPORTED'
    ) AS reported_count,

    COUNT(*) FILTER (
        WHERE value_status = 'ZERO'
    ) AS zero_count,

    COUNT(*) FILTER (
        WHERE value_status = 'MISSING'
    ) AS missing_count,

    COUNT(value) AS numeric_observations,

    ROUND(
        100.0 * COUNT(value) / COUNT(*),
        2
    ) AS coverage_pct

FROM observations

GROUP BY year
ORDER BY year;
