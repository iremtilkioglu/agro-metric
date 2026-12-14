
-- Agro Metric
-- Migration: 003
-- Description: Create data provenance and ETL tracking tables

BEGIN;

-- Data source registry
CREATE TABLE data_sources (
    source_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    source_code TEXT NOT NULL UNIQUE,
    source_name TEXT NOT NULL,
    source_url TEXT NOT NULL,
    license TEXT,
    attribution TEXT,
    description TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Source file registry
CREATE TABLE source_files (
    file_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    source_id BIGINT NOT NULL,

    filename TEXT NOT NULL,
    relative_path TEXT NOT NULL,
    file_format TEXT NOT NULL,
    dataset_category TEXT NOT NULL,

    sha256 VARCHAR(64) NOT NULL,
    size_bytes BIGINT NOT NULL,

    period_start SMALLINT,
    period_end SMALLINT,

    registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_file_source
        FOREIGN KEY (source_id)
        REFERENCES data_sources(source_id)
        ON DELETE RESTRICT,

    CONSTRAINT uq_source_file_version
        UNIQUE (source_id, relative_path, sha256),

    CONSTRAINT chk_file_format
        CHECK (file_format IN ('csv', 'geojson')),

    CONSTRAINT chk_sha256
        CHECK (sha256 ~ '^[a-f0-9]{64}$'),

    CONSTRAINT chk_file_size
        CHECK (size_bytes > 0),

    CONSTRAINT chk_source_period
        CHECK (
            (
                period_start IS NULL
                AND period_end IS NULL
            )
            OR
            (
                period_start IS NOT NULL
                AND period_end IS NOT NULL
                AND period_start <= period_end
            )
        )
);

-- ETL execution history
CREATE TABLE etl_runs (
    run_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    pipeline_name TEXT NOT NULL,
    pipeline_version TEXT NOT NULL,

    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,

    status TEXT NOT NULL DEFAULT 'RUNNING',

    records_read BIGINT NOT NULL DEFAULT 0,
    records_inserted BIGINT NOT NULL DEFAULT 0,
    records_rejected BIGINT NOT NULL DEFAULT 0,

    error_message TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,

    CONSTRAINT chk_etl_status
        CHECK (
            status IN ('RUNNING', 'SUCCESS', 'FAILED')
        ),

    CONSTRAINT chk_etl_record_counts
        CHECK (
            records_read >= 0
            AND records_inserted >= 0
            AND records_rejected >= 0
        ),

    CONSTRAINT chk_etl_completion_time
        CHECK (
            completed_at IS NULL
            OR completed_at >= started_at
        ),

    CONSTRAINT chk_etl_status_completion
        CHECK (
            (
                status = 'RUNNING'
                AND completed_at IS NULL
            )
            OR
            (
                status IN ('SUCCESS', 'FAILED')
                AND completed_at IS NOT NULL
            )
        )
);

COMMIT;
