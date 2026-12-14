
-- Agro Metric
-- Migration: 006
-- Description: Create analytical and spatial views

BEGIN;

-- Unified agricultural observations
CREATE VIEW vw_agricultural_observations AS
SELECT
    o.observation_id,
    o.province_code,
    p.province_name,
    o.year,

    c.crop_code,
    c.crop_name,

    cc.category_code,
    cc.category_name,

    i.indicator_code,
    i.indicator_name,

    u.unit_code,
    u.unit_name,

    o.value,
    o.value_status,
    o.raw_value,

    o.file_id,
    o.run_id

FROM observations AS o

JOIN provinces AS p
    ON o.province_code = p.province_code

JOIN indicators AS i
    ON o.indicator_id = i.indicator_id

JOIN units AS u
    ON i.unit_id = u.unit_id

LEFT JOIN crops AS c
    ON o.crop_id = c.crop_id

LEFT JOIN crop_categories AS cc
    ON c.category_id = cc.category_id;


-- Dataset coverage and missing value analysis
CREATE VIEW vw_data_coverage AS
SELECT
    year,

    COALESCE(category_code, 'land') AS dataset_category,

    indicator_code,
    unit_code,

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

    COUNT(value) AS valid_numeric_count,

    ROUND(
        100.0 * COUNT(value)
        / NULLIF(COUNT(*), 0),
        2
    ) AS coverage_pct

FROM vw_agricultural_observations

GROUP BY
    year,
    COALESCE(category_code, 'land'),
    indicator_code,
    unit_code;


-- National crop production
CREATE VIEW vw_national_production AS
SELECT
    year,
    crop_code,
    crop_name,
    category_code,
    unit_code,

    SUM(value) AS reported_production,

    COUNT(DISTINCT province_code)
        AS provinces_with_observations,

    COUNT(value)
        AS provinces_with_numeric_data,

    81 - COUNT(value)
        AS provinces_without_numeric_data,

    COUNT(value) = 81
        AS is_complete_coverage

FROM vw_agricultural_observations

WHERE
    indicator_code = 'production'
    AND unit_code = 't'
    AND crop_code IS NOT NULL

GROUP BY
    year,
    crop_code,
    crop_name,
    category_code,
    unit_code;


-- Geographic data for mapping services
CREATE VIEW vw_province_geometries AS
SELECT
    province_code,
    province_name,
    nuts3,
    district_count,
    center_lat,
    center_lon,
    source_area_km2,

    ST_AsGeoJSON(geom)::JSONB AS geometry

FROM provinces;

COMMIT;
