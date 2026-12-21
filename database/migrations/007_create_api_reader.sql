-- Agro Metric
-- Migration: 007
-- Description: Restrict API database privileges

BEGIN;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_roles
        WHERE rolname = 'agro_metric_reader'
    ) THEN
        CREATE ROLE agro_metric_reader NOLOGIN;
    END IF;
END
$$;

ALTER ROLE agro_metric_reader
    NOSUPERUSER
    NOCREATEDB
    NOCREATEROLE
    NOREPLICATION
    NOBYPASSRLS
    NOINHERIT;

ALTER ROLE agro_metric_reader
    SET default_transaction_read_only = on;

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON SCHEMA public FROM agro_metric_reader;

GRANT USAGE ON SCHEMA public TO agro_metric_reader;

REVOKE ALL PRIVILEGES
    ON ALL TABLES IN SCHEMA public
    FROM agro_metric_reader;

REVOKE ALL PRIVILEGES
    ON ALL SEQUENCES IN SCHEMA public
    FROM agro_metric_reader;

GRANT SELECT ON TABLE
    public.observations,
    public.provinces,
    public.crops,
    public.crop_categories,
    public.indicators,
    public.units,
    public.vw_agricultural_observations,
    public.vw_province_geometries
TO agro_metric_reader;

DO $$
BEGIN
    EXECUTE format(
        'REVOKE TEMPORARY ON DATABASE %I FROM PUBLIC',
        current_database()
    );

    EXECUTE format(
        'REVOKE ALL ON DATABASE %I FROM agro_metric_reader',
        current_database()
    );

    EXECUTE format(
        'GRANT CONNECT ON DATABASE %I TO agro_metric_reader',
        current_database()
    );
END
$$;

COMMIT;
