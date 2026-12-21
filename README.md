# Agro Metric

### Agricultural Data Intelligence & Geospatial Analytics

Agro Metric is an independent, bilingual agricultural analytics
platform for exploring crop production, regional patterns and
agricultural land statistics across Türkiye.

The platform combines official agricultural statistics with
geospatial data, deterministic analytical calculations and
interactive visualizations.

**Development status — 2026-12-21:** V1 application development
and local production-environment verification are complete.
Final local regression is complete. Source-rights review
and public deployment remain in progress.

## Key features

- Interactive national and provincial agricultural analysis.
- Province-level choropleth maps with 2D and 3D exploration.
- Historical map playback and comparable classification scales.
- Crop production trends and provincial rankings.
- Multi-year production heatmaps and crop comparisons.
- Agricultural land trends and regional comparisons.
- CSV export of supported analytical results.
- URL-based analysis filters.
- Responsive Turkish and English interfaces.
- Explicit missing-value and numeric-coverage reporting.
- Dedicated data sources and methodology page.

## Application pages

| Page | Purpose |
|---|---|
| Overview | Dataset indicators, production analysis and regional trends |
| Map Explorer | Interactive geographic and temporal exploration |
| Production Analysis | Historical production and crop comparisons |
| Agricultural Land | National and provincial land-use trends |
| Data and Methodology | Source inventory, data quality and calculation policies |

## Dataset overview

| Metric | Local snapshot |
|---|---:|
| Agricultural observations | 624,753 |
| Positive reported observations | 253,285 |
| Explicit zero observations | 14,066 |
| Missing observations | 357,402 |
| Numeric observations | 267,351 |
| Numeric coverage | 42.79% |
| Provinces | 81 |
| Crop classifications | 235 |
| Indicators | 14 |
| Temporal coverage | 2016–2025 |
| Source files | 25 (24 CSV, 1 GeoJSON) |
| Land reconciliation | 810/810 exact matches |
| Valid province geometries | 81/81 |
| REST API endpoints | 14 GET routes |

Numeric coverage measures the availability of numeric observations,
not statistical accuracy. Missing values are preserved rather than
imputed. Dataset counts refer to the original local snapshot.

## System architecture

```mermaid
flowchart TD
    A[TUIK MEDAS CSV] --> C[Python ETL and Validation]
    B[OSM Boundary GeoJSON] --> C
    C --> D[(PostgreSQL and PostGIS)]
    D --> E[FastAPI REST API]
    E --> F[Nginx Gateway]
    F --> G[React and TypeScript]
    G --> H[MapLibre GL JS]
    G --> I[Apache ECharts]
    G --> J[Analytical Tables and CSV]
```

The diagram represents the main data and application flow.
The production environment separates database and application
networks and exposes the frontend gateway on a loopback port.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Server state | TanStack Query |
| Routing | React Router |
| Internationalization | i18next, react-i18next |
| Mapping | MapLibre GL JS |
| Visualization | Apache ECharts |
| Backend | Python 3.12, FastAPI, Pydantic, Psycopg |
| Data engineering | Pandas, Shapely, SQL |
| Database | PostgreSQL 17, PostGIS 3 |
| Infrastructure | Docker Compose, Nginx |
| Testing | pytest, Vitest, Playwright |
| Code quality | Ruff, ESLint, TypeScript |
| Automation | GitHub Actions |

## Repository structure

```text
frontend/         React application, build utilities and browser tests
backend/          FastAPI routes, schemas, services and repositories
scripts/          ETL, validation and database administration
database/         SQL migrations, seeds and analytical queries
docker/           Database, backend and frontend container definitions
docs/             Research and architecture documentation
tests/            Backend unit, integration and dataset tests
.github/          Continuous integration workflows
```

## Engineering highlights

- Reproducible ETL with source fingerprints and provenance tracking.
- Explicit reported, zero, missing and absent observation semantics.
- Conservative annual-change calculations and coverage-aware totals.
- Separate spatial geometry and analytical map responses.
- Shared classification scales for comparable historical maps.
- Typed frontend API contracts generated from OpenAPI.
- URL-based filter state and language-specific application routes.
- Restricted database reader credentials and query resource limits.
- Isolated development, test and production database environments.
- Route-level code splitting and deferred visualization rendering.
- Build-time localized metadata, sitemap and structured data.
- Accessible fallback content when JavaScript is disabled.

Analytical calculations are deterministic. No paid AI API or
generative AI runtime is required.

## Local setup

Prerequisites: Git, uv, Docker with Compose, Python 3.12.16 (uv-managed), Node.js 24, npm and available loopback ports 5433, 8000 and 5173. The database image was built and tested on Apple Silicon ARM64 using postgres:17-trixie with PostGIS packages. The isolated test workflow has also passed its initial GitHub Actions verification on Ubuntu. Commands assume the repository root and a fresh database volume.

```bash
uv sync --locked
cp -n .env.example .env
# Edit .env locally.
# Set independent POSTGRES_PASSWORD and API_DB_PASSWORD values.
# Never commit credentials.
docker compose config --quiet
docker compose up -d --build database
docker compose ps
```

Wait for healthy status. The following applies migrations only to a new database; there is no migration history runner yet. Do not replay them over an existing schema.

```bash
for file in database/migrations/*.sql; do
  docker compose exec -T database psql -U agro_metric -d agro_metric -v ON_ERROR_STOP=1 < "$file" || break
done
```

Only continue if all eight migrations completed successfully. Apply the two seed files similarly:

```bash
for file in database/seeds/*.sql; do
  docker compose exec -T database psql -U agro_metric -d agro_metric -v ON_ERROR_STOP=1 < "$file" || break
done
```

### Configure the restricted API reader

After applying all migrations and seeds, configure the reader
account using the local database administration utility:

```bash
uv run python -m scripts.db.configure_api_reader
```

The API uses restricted reader credentials rather than the
database administrator account.

### Data prerequisites and ingestion

Raw and processed datasets are deliberately excluded. Obtain authorized source exports and the boundary file using [DATA_SOURCES.md](docs/research/DATA_SOURCES.md); reproduce the required filenames and directory layout. The original snapshot is required for expected-count checks. This guide cannot guarantee a fresh acquisition will match the snapshot because source revisions and reuse terms remain open.

```bash
uv run python -m scripts.etl.process_geo
uv run python -m scripts.etl.load_sources
uv run python -m scripts.etl.load_crops
uv run python -m scripts.etl.load_provinces
uv run python -m scripts.validation.validate_load_readiness
uv run python -m scripts.etl.load_observations
```

Run each step only after the preceding step succeeds. The observation loader refuses a nonempty observations table. Do not delete the volume or overwrite existing data to rerun it. Pipeline tests also require locally generated validation reports; generate these using the validation scripts and methodology documentation. This full clean-clone procedure has not been independently rehearsed.

### Start the API

```bash
uv run uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```

Open [Swagger](http://127.0.0.1:8000/docs) or [readiness](http://127.0.0.1:8000/api/v1/ready). Available metadata routes: `/api/v1/metadata/provinces`, `/crops`, `/categories`, `/indicators`, `/years` (same prefix). Crops accepts optional `category=cereals|fruits|vegetables`. See [API design](docs/architecture/API_DESIGN.md).


### Start the frontend

In a separate terminal, from the repository root:

```bash
cd frontend
npm ci
cp -n .env.example .env
npm run dev
```

Open [Agro Metric](http://localhost:5173/tr).

The Vite development proxy forwards API requests to the local
FastAPI server. Leave VITE_SITE_URL empty for local development
to retain the default noindex policy.

### API capabilities

All analytical and spatial routes use the /api/v1 prefix.

| Endpoint | Purpose |
|---|---|
| GET /analytics/overview | Dataset and coverage summary |
| GET /analytics/land-trend | National or provincial agricultural land history |
| GET /analytics/production-trend | Crop production history |
| GET /analytics/province-ranking | Provincial production ranking |
| GET /analytics/production-map | Province-level analytical map values |
| GET /spatial/provinces | Province boundary GeoJSON |

Together with system and metadata routes, the
application exposes 14 GET endpoints.

### Analytical integrity

- Preserve reported values, explicit zeros, missing values
  and absent observation records as distinct states.
- Report numeric coverage alongside incomplete totals.
- Calculate annual percentage change only for comparable
  consecutive years with complete numeric coverage and
  a nonzero previous value.
- Use competition ranking for equal production values.
- Calculate production shares before applying ranking limits.
- Keep geometry responses separate from analytical values.

### Example analytical request

```bash
curl "http://127.0.0.1:8000/api/v1/analytics/production-map?crop_code=01.24.21.00.00&year=2025"
```

The original local snapshot returns 81 province records,
424,900 tonnes of reported pear production and
98.77 percent numeric coverage.

These figures describe the local source snapshot,
not an independently verified complete national total.


## Testing and continuous integration

The project separates unit tests, isolated database
integration tests and original-dataset regression tests.

### Static analysis

```bash
uv sync --locked
uv run ruff check backend scripts tests
```

### Tests without original datasets

The isolated integration environment uses a disposable
PostgreSQL/PostGIS database on loopback port 5434.

It does not require the original agricultural datasets
or administrative boundary file.

Run from the repository root:

```bash
docker compose -f compose.test.yaml up -d --wait database
bash scripts/db/init_test_db.sh
```

The initialization script requires a fresh test database.
If a previous test environment exists, remove only that
environment before recreating it.

```bash
DB_HOST=127.0.0.1 DB_PORT=5434 POSTGRES_DB=agro_metric_test POSTGRES_USER=agro_metric_test POSTGRES_PASSWORD=local_test_only API_DB_USER=agro_metric_reader API_DB_PASSWORD=local_test_reader_only uv run pytest -m "not dataset" --strict-markers -q
```

Backend unit and isolated integration tests are maintained separately from original-dataset regression tests.

Remove the disposable test environment when finished:

```bash
docker compose -f compose.test.yaml down
```

### Dataset regression tests

These tests require the original local snapshot,
generated validation artifacts and populated
development database on port 5433.

```bash
uv run pytest -m dataset --strict-markers -q
```

Latest local result: 109 passed.

Do not run unfiltered pytest against the development
database. Isolated integration tests require their
dedicated database configuration.

### Frontend verification

From the frontend directory:

```bash
npm ci
npm run lint
npm run test
npm run build
```

With the populated development database and local API running:

```bash
npm run check:api
npm run test:integration
npx playwright install chromium
npm run test:e2e
```

The integration and browser suites exercise real API contracts,
analytical results, navigation, language switching, responsive
layouts, error handling and supported exports.

### GitHub Actions

The existing CI workflow runs backend static analysis and
isolated unit and integration tests using synthetic fixtures.

The frontend CI job is configured to run ESLint, Vitest,
TypeScript checks and the application build independently
of the backend job.

Remote verification of the expanded workflow is pending.

### Final local verification

Recorded on 2026-12-21:

| Suite | Passed |
|---|---:|
| Backend unit and isolated integration | 90 |
| Backend dataset regression | 109 |
| Frontend unit | 284 |
| Frontend API integration | 31 |
| Chromium end-to-end | 33 |
| Total automated tests | 547 |

All 547 automated tests passed. Additionally, 19 local
production HTTP checks passed.

Latest local mobile Lighthouse observation:

| Category | Score |
|---|---:|
| Performance | 89 |
| Accessibility | 100 |
| Best practices | 100 |
| SEO | 63 |

The SEO score reflects the intentional local noindex policy.
These scores are a single post-favicon-correction observation,
not a repeated benchmark median or public production result.

See the testing, performance and security reports for
verification scope and limitations.
Original-dataset regression tests remain local because the
source datasets are not distributed with the repository.

See the [testing report](docs/architecture/TESTING_REPORT.md)
for detailed evidence and limitations.

Stop the development database when finished:

```bash
docker compose stop database
```

This preserves the development database volume.

## Sources and usage rights

TÜİK MEDAS agricultural exports; OpenStreetMap-derived administrative boundaries (© OpenStreetMap contributors, source metadata declares ODbL-1.0). TÜİK redistribution rights and OSM derivative obligations are under review. No dataset redistribution permission is asserted. Do not publish raw/processed datasets, exports or restricted derived results before review. No project source-code license has been selected yet; the repository is private.

## Security and performance

The local production configuration includes:

- Separate application and database networks.
- No publicly published database or backend ports.
- Restricted database reader credentials.
- Query timeouts, connection limits and API rate limiting.
- Non-root application containers and read-only filesystems.
- Content Security Policy and additional HTTP security headers.
- Compressed HTTP responses and immutable asset caching.
- Route-level lazy loading and deferred visualization rendering.

Local verification does not constitute a security certification
or a public production performance guarantee.

## SEO and accessibility

- Turkish and English localized URLs.
- Canonical URLs and reciprocal language alternatives.
- Domain-controlled indexing and sitemap generation.
- Localized Open Graph and Twitter metadata.
- WebSite, WebApplication and Dataset structured data.
- HTTP 404 responses and permanent legacy-route redirects.
- Localized HTML fallback content without JavaScript.
- Keyboard navigation and responsive application layouts.

Full server-side rendering, external structured-data validation
and public search visibility measurement remain outside the
completed local V1 verification scope.

## Documentation

| Document | Purpose |
|---|---|
| [Frontend design](docs/architecture/FRONTEND_DESIGN.md) | UI architecture, analytics, maps and SEO |
| [API design](docs/architecture/API_DESIGN.md) | REST contracts and analytical policies |
| [Database design](docs/architecture/DATABASE_DESIGN.md) | Database architecture |
| [ERD](docs/architecture/ERD.md) | Entity relationships |
| [Database performance](docs/architecture/DATABASE_PERFORMANCE.md) | Local database measurements |
| [Deployment guide](docs/architecture/DEPLOYMENT.md) | Production setup and operations |
| [Security report](docs/architecture/SECURITY_REPORT.md) | Security controls and remaining risks |
| [Performance report](docs/architecture/PERFORMANCE_REPORT.md) | Application optimization and local measurements |
| [Technical debt](docs/architecture/TECHNICAL_DEBT.md) | Release gates and future improvements |
| [Testing report](docs/architecture/TESTING_REPORT.md) | Verification evidence |
| [Data sources](docs/research/DATA_SOURCES.md) | Provenance and usage rights |
| [Methodology](docs/research/METHODOLOGY.md) | Analytical methodology |
| [Data dictionary](docs/research/DATA_DICTIONARY.md) | Dataset definitions |
| [Data quality](docs/research/DATA_QUALITY_REPORT.md) | Validation findings |
| [Research log](docs/research/RESEARCH_LOG.md) | Research and decisions |
| [Architecture decisions](docs/architecture/adr/) | Technical trade-offs |
| [AI usage](docs/research/AI_USAGE.md) | AI-assisted development disclosure |
| [Changelog](CHANGELOG.md) | Development history |

## Limitations and roadmap

- Public deployment, HTTPS and external availability are pending.
- Source reuse and redistribution obligations require final review.
- Original datasets are not included in the repository.
- Full clean-clone reproduction requires independent verification.
- Automated migration history tracking is not implemented.
- Independent statistical and security review remains incomplete.
- Full server-side rendering and advanced analytical indicators
  are potential future improvements.

This project uses AI-assisted development with developer review and local execution. It is a portfolio research/development project, not a production service or professional agricultural recommendation system.
