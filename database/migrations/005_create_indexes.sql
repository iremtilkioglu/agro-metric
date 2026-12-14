
-- Agro Metric
-- Migration: 005
-- Description: Create spatial and analytical query indexes

BEGIN;

-- Spatial queries
CREATE INDEX idx_provinces_geom
    ON provinces
    USING GIST (geom);

-- Reference table relationships
CREATE INDEX idx_crops_category
    ON crops (category_id);

CREATE INDEX idx_indicators_unit
    ON indicators (unit_id);

-- National and regional indicator analysis
CREATE INDEX idx_observations_indicator_year
    ON observations (indicator_id, year);

-- Crop-based historical analysis
CREATE INDEX idx_observations_crop_indicator_year
    ON observations (crop_id, indicator_id, year);

-- Data provenance queries
CREATE INDEX idx_observations_file
    ON observations (file_id);

CREATE INDEX idx_observations_run
    ON observations (run_id);

COMMIT;
