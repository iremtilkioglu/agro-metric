#!/usr/bin/env bash

set -Eeuo pipefail
umask 077

cd "$(dirname "${BASH_SOURCE[0]}")/../.."

trap 'echo "[ERROR] Transfer failed at line $LINENO" >&2' ERR

production() {
    docker compose \
        --env-file .env.production \
        -f compose.production.yaml "$@"
}

echo "=== VERIFYING PRODUCTION TARGET ==="

target=$(production exec -T database \
    psql -X -At -v ON_ERROR_STOP=1 \
    -U agro_metric_admin -d agro_metric \
    -c "SELECT current_database() || ':' || current_user;" \
    < /dev/null)

if [ "$target" != "agro_metric:agro_metric_admin" ]; then
    echo "[ABORTED] Unexpected production database"
    exit 1
fi

table_count=$(production exec -T database \
    psql -X -At -v ON_ERROR_STOP=1 \
    -U agro_metric_admin -d agro_metric \
    -c "SELECT count(*) FROM pg_tables WHERE schemaname = 'public';" \
    < /dev/null)

if [ "$table_count" != "0" ]; then
    echo "[ABORTED] Production database is not empty"
    exit 1
fi

echo "[OK] Empty production database verified"

backup_dir=$(mktemp -d "${TMPDIR:-/tmp}/agro-metric-transfer.XXXXXX")
backup_file="$backup_dir/agro-metric.dump"

trap 'rm -f "$backup_file"; rmdir "$backup_dir"' EXIT

echo "=== CREATING DEVELOPMENT BACKUP ==="

docker compose exec -T database sh -c \
    'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner --no-acl' \
    < /dev/null > "$backup_file"

test -s "$backup_file"

ls -lh "$backup_file"

echo "=== RESTORING PRODUCTION DATABASE ==="

production exec -T database \
    pg_restore \
    -U agro_metric_admin \
    -d agro_metric \
    --no-owner \
    --no-acl \
    --exit-on-error \
    --single-transaction \
    < "$backup_file"

echo "=== APPLYING PRODUCTION PERMISSIONS ==="

for file in \
    database/migrations/007_create_api_reader.sql \
    database/migrations/008_api_resource_limits.sql
do
    echo "Applying: $file"

    production exec -T database \
        psql -X -v ON_ERROR_STOP=1 \
        -U agro_metric_admin \
        -d agro_metric < "$file"
done

echo "=== VERIFYING RESTORED DATA ==="

production exec -T database \
    psql -X -v ON_ERROR_STOP=1 \
    -U agro_metric_admin \
    -d agro_metric <<'SQL'
SELECT
    (SELECT count(*) FROM observations) AS observations,
    (SELECT count(*) FROM provinces) AS provinces,
    (SELECT count(*) FROM crops) AS crops,
    (SELECT count(*) FROM indicators) AS indicators;

SELECT PostGIS_Full_Version();

ANALYZE;
SQL

echo "[OK] Production database restored"
