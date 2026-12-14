
-- Agro Metric
-- Migration: 002
-- Description: Create geographic and agricultural reference tables

BEGIN;

-- Geographic dimension
CREATE TABLE provinces (
    province_code VARCHAR(2) PRIMARY KEY,
    province_name TEXT NOT NULL UNIQUE,
    district_count INTEGER,
    source_area_km2 NUMERIC,
    center_lat NUMERIC,
    center_lon NUMERIC,
    nuts3 VARCHAR(5) UNIQUE,
    wikidata_id TEXT,
    osm_id BIGINT UNIQUE,
    geom geometry(MultiPolygon, 4326) NOT NULL,

    CONSTRAINT chk_province_code
        CHECK (province_code ~ '^(0[1-9]|[1-7][0-9]|8[01])$'),

    CONSTRAINT chk_district_count
        CHECK (district_count >= 0),

    CONSTRAINT chk_source_area
        CHECK (source_area_km2 > 0),

    CONSTRAINT chk_center_lat
        CHECK (center_lat BETWEEN -90 AND 90),

    CONSTRAINT chk_center_lon
        CHECK (center_lon BETWEEN -180 AND 180),

    CONSTRAINT chk_province_geometry
        CHECK (
            ST_IsValid(geom)
            AND NOT ST_IsEmpty(geom)
        )
);

-- Agricultural category dimension
CREATE TABLE crop_categories (
    category_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_code TEXT NOT NULL UNIQUE,
    category_name TEXT NOT NULL
);

-- Agricultural product dimension
CREATE TABLE crops (
    crop_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_id BIGINT NOT NULL,
    crop_code TEXT NOT NULL UNIQUE,
    crop_name TEXT NOT NULL,

    CONSTRAINT fk_crop_category
        FOREIGN KEY (category_id)
        REFERENCES crop_categories(category_id)
        ON DELETE RESTRICT
);

-- Measurement unit dimension
CREATE TABLE units (
    unit_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    unit_code TEXT NOT NULL UNIQUE,
    unit_name TEXT NOT NULL,
    description TEXT
);

-- Agricultural indicator dimension
CREATE TABLE indicators (
    indicator_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    unit_id BIGINT NOT NULL,
    indicator_code TEXT NOT NULL UNIQUE,
    indicator_name TEXT NOT NULL,
    requires_crop BOOLEAN NOT NULL,
    description TEXT,

    CONSTRAINT fk_indicator_unit
        FOREIGN KEY (unit_id)
        REFERENCES units(unit_id)
        ON DELETE RESTRICT
);

COMMIT;
