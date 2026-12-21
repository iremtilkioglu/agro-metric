#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/../.."

echo "Initializing Agro Metric test database..."

apply_sql() {
    local file="$1"

    echo "Applying: $file"

    docker compose -f compose.test.yaml exec -T database \
        psql -X \
        -v ON_ERROR_STOP=1 \
        -U agro_metric_test \
        -d agro_metric_test < "$file"
}

for file in database/migrations/*.sql; do
    apply_sql "$file"
done

for file in database/seeds/*.sql; do
    apply_sql "$file"
done

apply_sql tests/fixtures/seed_test_data.sql

echo "Configuring restricted test API role..."

docker compose -f compose.test.yaml exec -T database     psql -X -v ON_ERROR_STOP=1     -U agro_metric_test     -d agro_metric_test <<'SQL'
ALTER ROLE agro_metric_reader
    LOGIN PASSWORD 'local_test_reader_only';
SQL

echo "Test database initialized successfully."
