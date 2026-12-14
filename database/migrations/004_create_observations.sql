
-- Agro Metric
-- Migration: 004
-- Description: Create agricultural observations and integrity rules

BEGIN;

CREATE TABLE observations (
    observation_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    province_code VARCHAR(2) NOT NULL,
    crop_id BIGINT,
    indicator_id BIGINT NOT NULL,
    file_id BIGINT NOT NULL,
    run_id BIGINT NOT NULL,

    year SMALLINT NOT NULL,

    value NUMERIC,
    value_status TEXT NOT NULL,
    raw_value TEXT NOT NULL,

    original_breakdown TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_observation_province
        FOREIGN KEY (province_code)
        REFERENCES provinces(province_code)
        ON DELETE RESTRICT,

    CONSTRAINT fk_observation_crop
        FOREIGN KEY (crop_id)
        REFERENCES crops(crop_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_observation_indicator
        FOREIGN KEY (indicator_id)
        REFERENCES indicators(indicator_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_observation_file
        FOREIGN KEY (file_id)
        REFERENCES source_files(file_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_observation_run
        FOREIGN KEY (run_id)
        REFERENCES etl_runs(run_id)
        ON DELETE RESTRICT,

    CONSTRAINT uq_observation_identity
        UNIQUE NULLS NOT DISTINCT (
            province_code,
            year,
            crop_id,
            indicator_id
        ),

    CONSTRAINT chk_observation_year
        CHECK (year BETWEEN 2016 AND 2025),

    CONSTRAINT chk_observation_status
        CHECK (
            value_status IN (
                'REPORTED',
                'ZERO',
                'MISSING'
            )
        ),

    CONSTRAINT chk_observation_finite_value
        CHECK (
            value IS NULL
            OR value NOT IN (
                'NaN'::NUMERIC,
                'Infinity'::NUMERIC,
                '-Infinity'::NUMERIC
            )
        ),

    CONSTRAINT chk_observation_value_status
        CHECK (
            (
                value_status = 'REPORTED'
                AND value IS NOT NULL
                AND value > 0
            )
            OR
            (
                value_status = 'ZERO'
                AND value IS NOT NULL
                AND value = 0
            )
            OR
            (
                value_status = 'MISSING'
                AND value IS NULL
            )
        )
);

-- Validate crop applicability for each indicator.

CREATE FUNCTION validate_observation_crop()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    crop_required BOOLEAN;
BEGIN
    SELECT requires_crop
    INTO STRICT crop_required
    FROM indicators
    WHERE indicator_id = NEW.indicator_id;

    IF crop_required AND NEW.crop_id IS NULL THEN
        RAISE EXCEPTION
            'This indicator requires a crop reference';
    END IF;

    IF NOT crop_required AND NEW.crop_id IS NOT NULL THEN
        RAISE EXCEPTION
            'This indicator does not accept a crop reference';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_observation_crop
BEFORE INSERT OR UPDATE OF crop_id, indicator_id
ON observations
FOR EACH ROW
EXECUTE FUNCTION validate_observation_crop();

COMMIT;
