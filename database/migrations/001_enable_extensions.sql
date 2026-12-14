
-- Agro Metric
-- Migration: 001
-- Description: Enable required database extensions

BEGIN;

CREATE EXTENSION IF NOT EXISTS postgis;

COMMIT;
