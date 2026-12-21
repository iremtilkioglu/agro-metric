-- Agro Metric
-- Migration: 008
-- Description: Apply API database resource limits

BEGIN;

ALTER ROLE agro_metric_reader
    CONNECTION LIMIT 20;

ALTER ROLE agro_metric_reader
    SET statement_timeout = '5s';

ALTER ROLE agro_metric_reader
    SET lock_timeout = '2s';

ALTER ROLE agro_metric_reader
    SET idle_in_transaction_session_timeout = '15s';

ALTER ROLE agro_metric_reader
    SET transaction_timeout = '15s';

ALTER ROLE agro_metric_reader
    SET temp_file_limit = '64MB';

ALTER ROLE agro_metric_reader
    SET work_mem = '4MB';

COMMIT;
