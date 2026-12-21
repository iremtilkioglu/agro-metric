# Deployment and Operations Guide

- Project: Agro Metric
- Date: 2026-12-21
- Status: Local production verified; public deployment pending

## 1. Deployment architecture

The production environment consists of three services:

| Service | Responsibility | Host exposure |
|---|---|---|
| Database | PostgreSQL and PostGIS | None |
| Backend | FastAPI analytical API | None |
| Frontend | Nginx, static application and API proxy | Loopback only |

```mermaid
flowchart TD
    A[Public HTTPS entry point - pending] --> B[Nginx frontend gateway]
    B --> C[Static React application]
    B --> D[FastAPI backend]
    D --> E[(PostgreSQL and PostGIS)]
```

The production database network is internal.
Only the backend connects to both production networks.

A public HTTPS entry point must be configured separately.

## 2. Environment separation

| Environment | Database storage | Entry point |
|---|---|---|
| Development | Persistent development volume | Vite and local API |
| Testing | Disposable tmpfs storage | Isolated test database |
| Production | Independent persistent volume | Nginx on port 8080 by default |

Never use development database credentials in production.

Never remove a persistent database volume as part of
routine deployment or troubleshooting.

## 3. Prerequisites

- Git and Docker with Compose.
- uv and the locked Python dependencies.
- Authorized agricultural source data.
- A populated development database for the current transfer workflow.
- Sufficient memory, CPU and persistent storage.

Configured container memory limits total 2176 MiB.
Configured CPU limits total 3.5 CPUs.

These are resource ceilings, not measured minimum hosting
requirements. Host operating system and Docker overhead
must also be considered.

## 4. Production configuration

From the repository root:

```bash
uv sync --locked
cp -n .env.production.example .env.production
chmod 600 .env.production
```

Configure the following values locally:

| Variable | Purpose |
|---|---|
| POSTGRES_DB | agro_metric |
| POSTGRES_USER | agro_metric_admin |
| POSTGRES_PASSWORD | Independent administrator secret |
| API_DB_USER | agro_metric_reader |
| API_DB_PASSWORD | Independent reader secret, at least 32 characters |
| VITE_SITE_URL | Public application origin, empty for local verification |
| HTTP_PORT | Local gateway port, default 8080 |

Generate strong random credentials using a trusted local
password generator.

Never commit or publish the production environment file.

Validate the Compose configuration without printing secrets:

```bash
docker compose --env-file .env.production -f compose.production.yaml config --quiet
```

## 5. Initialize a new production database

This procedure applies only to a new, empty production database.

It assumes the development database contains the authorized,
validated source snapshot.

Start the production database:

```bash
docker compose --env-file .env.production -f compose.production.yaml up -d --build --wait database
```

Transfer the development snapshot:

```bash
bash scripts/db/restore_production.sh
```

The transfer script:

- Verifies the expected production database and administrator.
- Refuses a target containing public tables.
- Creates a temporary custom-format development database dump.
- Restores without original ownership or access grants.
- Uses a single transaction for the restore operation.
- Applies reader permissions and resource-limit migrations.
- Reports restored reference and observation counts.
- Updates database planner statistics.
- Removes the temporary transfer dump.

Expected counts for the original snapshot:

| Entity | Count |
|---|---:|
| Observations | 624753 |
| Provinces | 81 |
| Crops | 235 |
| Indicators | 14 |

The script reports these counts but does not automatically
assert their expected values. Review the output before continuing.

Configure production reader credentials:

```bash
uv run python scripts/db/configure_production_reader.py
```

The reader utility validates the expected production identity
and independent credential requirements.

Do not rerun the transfer script against an initialized
production database.

## 6. Start the application

```bash
docker compose --env-file .env.production -f compose.production.yaml up -d --build --wait
```

Inspect service status:

```bash
docker compose --env-file .env.production -f compose.production.yaml ps
```

With the default gateway port:

```bash
curl --fail http://127.0.0.1:8080/api/v1/health
curl --fail http://127.0.0.1:8080/api/v1/ready
curl --fail http://127.0.0.1:8080/api/v1/analytics/overview
```

Open http://127.0.0.1:8080/tr in a browser.

Verify both languages, analytical filters, maps, charts
and supported CSV exports.

## 7. Public deployment requirements

Public deployment requires additional infrastructure.

Before making the application accessible:

- Complete source reuse and attribution review.
- Select a hosting environment with persistent database storage.
- Configure DNS or a supported public application hostname.
- Configure HTTPS termination.
- Preserve the loopback-only application gateway.
- Configure trusted reverse proxy client addressing.
- Verify redirect schemes and public URL behavior.
- Configure the real VITE_SITE_URL origin.
- Establish backup, recovery and monitoring procedures.
- Review firewall and administrative access policies.

VITE_SITE_URL is a frontend build-time setting.

Changing it requires rebuilding the frontend image.

Do not expose PostgreSQL or the FastAPI service directly
to the public internet.

## 8. Application updates

For frontend-only changes:

```bash
docker compose --env-file .env.production -f compose.production.yaml up -d --build --no-deps frontend
```

For backend-only changes without database schema changes:

```bash
docker compose --env-file .env.production -f compose.production.yaml up -d --build --no-deps backend
```

Verify readiness and application behavior after every update.

Database schema changes require a separate reviewed migration
procedure and a recoverable backup.

Automated migration history tracking is not implemented.

## 9. SEO deployment verification

With a valid public origin configured, verify:

- Localized canonical URLs.
- Reciprocal hreflang alternatives.
- Public sitemap.xml and robots.txt.
- Indexable supported application routes.
- Non-indexable unknown routes.
- HTTP 404 and legacy-route redirects.
- JSON-LD structured data.
- HTTPS canonical and redirect consistency.
- Browser security policy compatibility.

Local builds intentionally remain noindex.

Public indexing and generative-engine visibility are not guaranteed.

## 10. Backup and recovery

The database transfer utility is not a durable backup system.

Before public operation, establish:

- Scheduled database backups.
- Secure off-host backup storage.
- Backup retention rules.
- Integrity verification.
- Tested restoration procedures.
- Recovery time and recovery point objectives.

Database dumps may contain source-derived data and must be
handled according to applicable usage and redistribution terms.

Never use destructive volume removal as a recovery strategy.

## 11. Operational commands

Inspect recent application logs:

```bash
docker compose --env-file .env.production -f compose.production.yaml logs --tail=100 backend frontend
```

Stop production services while preserving their volumes:

```bash
docker compose --env-file .env.production -f compose.production.yaml stop
```

Restart existing services:

```bash
docker compose --env-file .env.production -f compose.production.yaml start
```

Review readiness after restarting.

## 12. Release limitations

- Public hosting has not been selected.
- Public TLS and reverse proxy behavior remain unverified.
- Durable backup automation is not implemented.
- Automated deployment and rollback are not implemented.
- Container base image tags are not digest-pinned.
- Development and production share a database image tag.
- Independent clean-host reproduction remains pending.
- Public workload capacity has not been established.

## 13. Related documentation

- [Security report](SECURITY_REPORT.md)
- [Performance report](PERFORMANCE_REPORT.md)
- [Testing report](TESTING_REPORT.md)
- [Production isolation ADR](adr/0009-production-isolation.md)
