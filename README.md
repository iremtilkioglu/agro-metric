# Agro Metric

Agricultural data intelligence and geospatial analytics for Türkiye.

**Development checkpoint — 2026-12-15.** The agricultural data pipeline, PostgreSQL/PostGIS database, metadata API, analytical endpoints, spatial API and automated CI infrastructure are implemented. The React frontend is pending. UI design and mapping technology are not finalized.

## Current results

| Metric | Local result |
|---|---:|
| Agricultural observations | 624,753 |
| Numeric / missing observations | 267,351 / 357,402 |
| Provinces / crops | 81 / 235 |
| Years | 2016–2025 |
| Source files | 25 (24 CSV, 1 GeoJSON) |
| Land reconciliation | 810/810 exact matches |
| First ETL run | 11.83 s, 0 rejected |
| Automated tests | 161 passed locally |
| Unit / integration / dataset tests | 22 / 30 / 109 |
| API endpoints | 14 GET routes |
| Valid province geometries | 81/81 |
| Spatial response size | 2.666 MiB |
| Production map response size | 11.41 KiB |

These are developer-observed local measurements, not production guarantees. Numeric coverage is 42.79%; missing values are preserved, not imputed. See the [performance report](docs/architecture/DATABASE_PERFORMANCE.md) and [testing report](docs/architecture/TESTING_REPORT.md).

## Architecture

Python 3.12.16, uv, Pandas, Shapely, Psycopg, PostgreSQL 17, PostGIS 3, Docker Compose, FastAPI, Pydantic, pytest, Ruff. React/TypeScript/Vite is the planned frontend. The database has nine application tables, six migrations, two seeds, four views and seven explicit indexes.

```text
backend/          FastAPI routes, schemas, services, repositories, pool
scripts/          ETL, validation and database connection utilities
database/         SQL migrations, seeds and queries
docker/           Custom database image
docs/             Research and architecture documentation
tests/            Unit, isolated integration and dataset tests
```


## System architecture

```mermaid
flowchart TD
    A[TUIK agricultural CSV files] --> C[Python ETL and validation]
    B[Administrative boundary GeoJSON] --> C
    C --> D[(PostgreSQL and PostGIS)]
    D --> E[FastAPI repositories]
    E --> F[Analytics and spatial services]
    F --> G[Versioned REST API]
    E --> G
    G -.-> H[React dashboard - planned]
```

The backend follows a modular architecture with typed
API contracts and separated query responsibilities.

Analytical calculations are deterministic. No paid AI
API or generative AI runtime is required.

## Local setup

Prerequisites: Git, uv, Docker Desktop with Compose, Python 3.12.16 (uv-managed), available loopback ports 5433 and 8000. The database image was built and tested on Apple Silicon ARM64 using postgres:17-trixie with PostGIS packages. The isolated test workflow has also passed its initial GitHub Actions verification on Ubuntu. Commands assume the repository root and a fresh database volume.

```bash
uv sync --locked
cp -n .env.example .env
# Edit .env locally: set a non-placeholder password; never commit it.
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

Only continue if all six migrations completed successfully. Apply the two seed files similarly:

```bash
for file in database/seeds/*.sql; do
  docker compose exec -T database psql -U agro_metric -d agro_metric -v ON_ERROR_STOP=1 < "$file" || break
done
```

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
DB_HOST=127.0.0.1 DB_PORT=5434 POSTGRES_DB=agro_metric_test POSTGRES_USER=agro_metric_test POSTGRES_PASSWORD=local_test_only uv run pytest -m "not dataset" --strict-markers -q
```

Latest local result: 52 passed.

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

### GitHub Actions

The CI workflow installs locked dependencies,
runs Ruff, initializes the synthetic test database,
executes unit and integration tests, and cleans up.

The initial CI pull request passed.
Original-dataset tests are intentionally excluded.

The spatial analytics branch has passed local tests;
remote CI verification is pending at this checkpoint.

See the [testing report](docs/architecture/TESTING_REPORT.md)
for detailed evidence and limitations.

Stop the development database when finished:

```bash
docker compose stop database
```

This preserves the development database volume.

## Sources and usage rights

TÜİK MEDAS agricultural exports; OpenStreetMap-derived administrative boundaries (© OpenStreetMap contributors, source metadata declares ODbL-1.0). TÜİK redistribution rights and OSM derivative obligations are under review. No dataset redistribution permission is asserted. Do not publish raw/processed datasets, exports or restricted derived results before review. No project source-code license has been selected yet; the repository is private.

## Documentation and roadmap

- [Research log](docs/research/RESEARCH_LOG.md), [methodology](docs/research/METHODOLOGY.md), [data dictionary](docs/research/DATA_DICTIONARY.md), [quality report](docs/research/DATA_QUALITY_REPORT.md)
- [Database design](docs/architecture/DATABASE_DESIGN.md), [ERD](docs/architecture/ERD.md), [AI-assisted development policy](docs/research/AI_USAGE.md), [changelog](CHANGELOG.md)
- [Architecture decision records](docs/architecture/adr/)
- Next: collaborative UI design, React integration, interactive choropleth maps, browser verification and reproducible delivery.
- Further work: advanced analytical indicators, additional quality endpoints, security review and performance evaluation.

This project uses AI-assisted development with developer review and local execution. It is a portfolio research/development project, not a production service or professional agricultural recommendation system.
