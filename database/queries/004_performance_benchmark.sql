
-- Agro Metric
-- Query: 004
-- Description: Analytical and spatial performance benchmarks

-- Benchmark 01: Dataset overview

EXPLAIN (ANALYZE, BUFFERS)
SELECT
    COUNT(*) AS total_observations,
    COUNT(value) AS numeric_observations
FROM observations;


-- Benchmark 02: National crop production

EXPLAIN (ANALYZE, BUFFERS)
SELECT
    crop_code,
    crop_name,
    reported_production,
    provinces_with_numeric_data,
    is_complete_coverage
FROM vw_national_production
WHERE year = 2025
ORDER BY reported_production DESC NULLS LAST
LIMIT 10;


-- Benchmark 03: Provincial historical analysis

EXPLAIN (ANALYZE, BUFFERS)
SELECT
    year,
    value
FROM vw_agricultural_observations
WHERE province_code = '35'
    AND indicator_code = 'total_agricultural_area'
ORDER BY year;


-- Benchmark 04: Spatial intersection

EXPLAIN (ANALYZE, BUFFERS)
SELECT
    province_code,
    province_name
FROM provinces
WHERE ST_Intersects(
    geom,
    ST_MakeEnvelope(
        26.0,
        37.0,
        29.0,
        39.5,
        4326
    )
);
