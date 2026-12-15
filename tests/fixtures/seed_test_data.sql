-- Agro Metric
-- Synthetic integration test dataset.
-- All measurements and geometries are artificial.

BEGIN;

-- Prevent accidental execution against the development database.

DO $$
BEGIN
    IF current_database() <> 'agro_metric_test' THEN
        RAISE EXCEPTION 'Fixtures require agro_metric_test database';
    END IF;
END;
$$;

-- Synthetic province geometries.

INSERT INTO provinces (
    province_code,
    province_name,
    geom
)
VALUES
    (
        '01',
        'Adana',
        ST_Multi(ST_MakeEnvelope(35, 37, 35.1, 37.1, 4326))
    ),
    (
        '35',
        'İzmir',
        ST_Multi(ST_MakeEnvelope(27, 38, 27.1, 38.1, 4326))
    );

-- Test crop.

INSERT INTO crops (
    category_id,
    crop_code,
    crop_name
)
SELECT
    category_id,
    'TEST-PEAR',
    'Synthetic Pear'
FROM crop_categories
WHERE category_code = 'fruits';

-- Synthetic data source.

INSERT INTO data_sources (
    source_code,
    source_name,
    source_url,
    description
)
VALUES (
    'synthetic_test',
    'Synthetic Test Dataset',
    'https://example.invalid',
    'Artificial data for integration testing'
);

-- Source file provenance.

INSERT INTO source_files (
    source_id,
    filename,
    relative_path,
    file_format,
    dataset_category,
    sha256,
    size_bytes,
    period_start,
    period_end
)
SELECT
    source_id,
    'synthetic.csv',
    'fixtures/synthetic.csv',
    'csv',
    'fruits',
    repeat('0', 64),
    1,
    2019,
    2025
FROM data_sources
WHERE source_code = 'synthetic_test';

-- Test ETL execution.

INSERT INTO etl_runs (
    pipeline_name,
    pipeline_version,
    status,
    completed_at,
    records_read,
    records_inserted,
    records_rejected
)
VALUES (
    'synthetic_fixture',
    '1.0.0',
    'SUCCESS',
    NOW(),
    9,
    9,
    0
);

-- Controlled agricultural production observations.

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
SELECT
    v.province_code,
    c.crop_id,
    i.indicator_id,
    f.file_id,
    r.run_id,
    v.year,
    v.value,
    v.value_status,
    COALESCE(v.value::TEXT, '-'),
    'Synthetic production fixture'
FROM (
    VALUES
        ('01', 2019, 100::NUMERIC, 'REPORTED'),
        ('35', 2019, 100::NUMERIC, 'REPORTED'),
        ('35', 2020, 100::NUMERIC, 'REPORTED'),
        ('35', 2021, 120::NUMERIC, 'REPORTED'),
        ('35', 2022, 0::NUMERIC, 'ZERO'),
        ('35', 2023, NULL::NUMERIC, 'MISSING'),
        ('35', 2025, 150::NUMERIC, 'REPORTED'),
        ('01', 2020, 200::NUMERIC, 'REPORTED'),
        ('01', 2021, 0::NUMERIC, 'ZERO')
) AS v (
    province_code,
    year,
    value,
    value_status
)
JOIN crops c
    ON c.crop_code = 'TEST-PEAR'
JOIN indicators i
    ON i.indicator_code = 'production'
JOIN source_files f
    ON f.relative_path = 'fixtures/synthetic.csv'
JOIN etl_runs r
    ON r.pipeline_name = 'synthetic_fixture';

COMMIT;
