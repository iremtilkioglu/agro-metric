# Agro Metric

Agricultural data intelligence and geospatial analytics for Türkiye.

**Development checkpoint — proposed v0.1.0 (2026-12-14).** The local data pipeline, PostgreSQL/PostGIS database and metadata API are implemented. Analytics/spatial HTTP APIs and the React frontend are planned, not yet delivered. UI design and mapping technology are not finalized.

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
| Automated tests | 58 passed |
| API endpoints | 8 GET routes |

These are developer-observed local measurements, not production guarantees. Numeric coverage is 42.79%; missing values are preserved, not imputed. See the [performance report](docs/architecture/DATABASE_PERFORMANCE.md) and [testing report](docs/architecture/TESTING_REPORT.md).

## Architecture

Python 3.12.16, uv, Pandas, Shapely, Psycopg, PostgreSQL 17, PostGIS 3, Docker Compose, FastAPI, Pydantic, pytest, Ruff. React/TypeScript/Vite is the planned frontend. The database has nine application tables, six migrations, two seeds, four views and seven explicit indexes.

```text
backend/          FastAPI routes, schemas, repositories, pool
scripts/          ETL, validation and database connection utilities
database/         SQL migrations, seeds and queries
docker/           Custom database image
docs/             Research and architecture documentation
tests/            Pipeline, database and API tests
```

## Local setup

Prerequisites: Git, uv, Docker Desktop with Compose, Python 3.12.16 (uv-managed), available loopback ports 5433 and 8000. The database image was built and tested on Apple Silicon ARM64 using postgres:17-trixie with PostGIS packages. Other platforms have not been verified. Commands assume the repository root and a fresh database volume.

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

### Tests

```bash
uv run ruff check backend scripts tests
uv run pytest -q
```

The complete test suite requires the local populated database, original datasets and validation artifacts. Public-clone CI and independent test fixtures are pending. Stop the local database using `docker compose stop database` when finished; this preserves the volume.

## Sources and usage rights

TÜİK MEDAS agricultural exports; OpenStreetMap-derived administrative boundaries (© OpenStreetMap contributors, source metadata declares ODbL-1.0). TÜİK redistribution rights and OSM derivative obligations are under review. No dataset redistribution permission is asserted. Do not publish raw/processed datasets, exports or restricted derived results before review. No project source-code license has been selected yet; the proposed initial repository is private.

## Documentation and roadmap

- [Research log](docs/research/RESEARCH_LOG.md), [methodology](docs/research/METHODOLOGY.md), [data dictionary](docs/research/DATA_DICTIONARY.md), [quality report](docs/research/DATA_QUALITY_REPORT.md)
- [Database design](docs/architecture/DATABASE_DESIGN.md), [ERD](docs/architecture/ERD.md), [AI-assisted development policy](docs/research/AI_USAGE.md), [changelog](CHANGELOG.md)
- Next: analytics and spatial APIs, data quality endpoints, collaborative UI design, React integration, automated end-to-end verification and reproducible delivery.

This project uses AI-assisted development with developer review and local execution. It is a portfolio research/development project, not a production service or professional agricultural recommendation system.
