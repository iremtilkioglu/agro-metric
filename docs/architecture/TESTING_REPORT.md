# Agro Metric — Testing and Verification Report

Updated: 2026-12-21 | Initial baseline: 2026-12-14 | Local ARM64 development

## Initial baseline results - 2026-12-14

| Suite | Tests | Result |
|---|---:|---|
| Value parser | 13 | Passed |
| Metadata parser | 9 | Passed |
| Data pipeline | 12 | Passed |
| Database integrity | 12 | Passed |
| API metadata/system | 12 | Passed |
| Total | 58 | Passed |

Final developer terminal run: `58 passed in 1.02s`, no warnings. Ruff reported all checks passed. Earlier API run: 12 passed in 0.68 s with a Starlette deprecation warning. Replacing the dev dependency httpx with httpx2 resolved the warning; a subsequent full run passed in 1.04 s, then 1.02 s. Python 3.12.16, pytest 9.2.0, PostgreSQL 17.12 and PostGIS 3.7.0.

## Test coverage by behavior (not code coverage)

The pipeline tests cover selected parsing, normalization and report checks. Database tests verify duplicate rejection, negative value rejection, invalid province FK, out-of-range year, missing/numeric mismatch, reported/null mismatch, zero/positive mismatch, missing required crop, infinity rejection, total count, geometry validity and successful ETL history. Invalid inserts use a rollback transaction; sequence increments may remain. The API tests verify root, health, readiness, all province codes, all crops, three category filter cases, invalid category 422, categories, indicators and years. TestClient runs the application lifespan without needing a live Uvicorn process; the populated Docker database must be available.

## Dataset test reproduction

From the project root, with uv installed and the local dataset/database initialized:

```bash
uv sync --locked
uv run ruff check backend scripts tests
uv run pytest -m dataset --strict-markers -q
uv run pytest tests/test_api_metadata.py -v
uv run pytest tests/test_database_integrity.py -v
```

Pytest configuration in pyproject.toml sets pythonpath to the project root and testpaths to tests. The dataset suite is not hermetic: pipeline tests require local data or generated artifacts, and API/database integration tests require the loaded snapshot. A fresh public clone without datasets cannot run the full suite successfully.

## Additional validation

- 25 source files registered; repeat registration inserted zero additional records.
- 624,753 unique observation identities; 235 distinct crop codes; no cross-category overlap.
- 365 reference records, 624,753 observations, 267,351 numeric values.
- 810/810 exact SQL land reconciliations; zero discrepancy.
- 81/81 valid, non-empty MultiPolygon geometries with SRID 4326.
- Four initial SQL execution plans captured; see DATABASE_PERFORMANCE.md.
- Swagger manually exercised system and metadata routes, including fruits category (81 records).

## Historical limitations - 2026-12-14

No coverage percentage has been measured. No isolated test database, public-data-free CI, browser E2E tests, API failure-path tests, concurrency or repeated performance tests yet. The negative tests establish selected rejection behaviors, not every constraint permutation (including duplicate null-crop keys and forbidden crop on land indicators). Full row-level reconciliation and geographic topology/accuracy checks remain open. Results are developer-provided local terminal evidence; documentation review did not independently rerun tests or inspect the entire source repository.

## 2026-12-15 verification checkpoint

### Current test results

| Test group | Tests | Result |
|---|---:|---|
| Unit tests | 22 | Passed |
| Isolated integration tests | 30 | Passed |
| Dataset regression tests | 109 | Passed |
| Total | 161 | Passed |

The test groups were executed separately against their
appropriate environments.

- Dataset suite: 109 passed, 43 deselected, 1.41 s.
- Unit and integration suite: 52 passed, 109 deselected, 0.61 s.
- Ruff: all checks passed.

The dataset run preceded the addition of nine final
production-map integration tests.

These are local developer-observed results, not an
independent verification or a code coverage measurement.

### Test architecture

| Category | Database | Source data |
|---|---|---|
| Unit | Not required | Not required |
| Integration | Isolated PostgreSQL/PostGIS | Synthetic fixtures |
| Dataset | Populated development database | Original snapshot and reports |

The isolated database uses compose.test.yaml,
port 5434 and database agro_metric_test.

The development database remains on port 5433.

Synthetic database storage uses tmpfs and is disposable.
Integration tests include environment guards to prevent
accidental execution against the development database.

### Synthetic fixture design

The fixture contains two registered provinces,
one synthetic crop and nine production observations.

It represents:

- Positive reported production.
- Explicit zero production.
- Missing numeric values.
- Absent observation records.
- Equal production values and ranking ties.
- Partial national coverage.
- Annual percentage change.
- Undefined percentage shares when total production is zero.
- Synthetic MultiPolygon geometries.

The fixture does not require redistribution of original
agricultural datasets or administrative boundary geometries.

### Analytics and spatial verification

Automated tests cover:

- Analytics overview and observation count consistency.
- National and provincial agricultural land trends.
- Crop production trends and annual change calculations.
- Invalid parameters and unknown identifiers.
- Simulated database operational failures.
- Provincial production ranking and deterministic ties.
- Ranking limits and national production shares.
- GeoJSON structure and geometry validity.
- Spatial and metadata identifier consistency.
- Production map missingness semantics.
- Ranking and production map consistency.
- Spatial and production map identifier consistency.

### Reproduce isolated tests

Run from the repository root.

The following commands recreate only the disposable
test database. They must not target the development
Compose configuration.

```bash
docker compose -f compose.test.yaml down
docker compose -f compose.test.yaml up -d --wait database
bash scripts/db/init_test_db.sh
```

The initialization script applies migrations, reference
seeds and synthetic fixtures to a fresh test database.

```bash
DB_HOST=127.0.0.1 DB_PORT=5434 POSTGRES_DB=agro_metric_test POSTGRES_USER=agro_metric_test POSTGRES_PASSWORD=local_test_only uv run pytest -m "not dataset" --strict-markers -q
```

Stop and remove the disposable test environment:

```bash
docker compose -f compose.test.yaml down
```

Do not use an unfiltered pytest command against the
development database because integration tests require
the isolated database environment.

### Continuous integration

GitHub Actions runs the workflow defined in
.github/workflows/ci.yml.

The workflow:

1. Checks out the repository.
2. Installs Python and locked dependencies using uv.
3. Runs Ruff.
4. Starts the isolated PostgreSQL/PostGIS database.
5. Applies migrations, seeds and synthetic fixtures.
6. Executes unit and integration tests.
7. Collects database logs on failure.
8. Removes the test environment.

The CI infrastructure passed its initial pull request
verification. The spatial analytics branch has passed
local verification; its remote CI run is pending.

Dataset tests are intentionally excluded from CI
because the original datasets are not distributed.

### Historical limitations — 2026-12-15

- Statement and branch coverage have not been measured.
- Browser end-to-end tests are not implemented.
- Complete national coverage is not represented by the
  two-province synthetic fixture.
- Synthetic geometries do not represent actual boundary
  complexity or shared-boundary topology.
- Database failure tests use simulated exceptions;
  live outage and recovery behavior remain unverified.
- Full dataset tests require the original local snapshot.
- Concurrent workloads and production load remain untested.
- Independent source reconciliation and code review
  remain incomplete.
- Automated branch protection is not enforced.

## 2026-12-21 verification checkpoint

### Current test architecture

| Suite | Tool | Environment |
|---|---|---|
| Backend unit | pytest | Python environment |
| Backend isolated integration | pytest | Synthetic PostgreSQL/PostGIS |
| Backend dataset regression | pytest | Original development snapshot |
| Frontend unit | Vitest | Local test environment |
| Frontend integration | Vitest | Live API and populated development database |
| Browser end-to-end | Playwright | Chromium, Vite and live API |
| Production smoke checks | HTTP and Chromium | Docker production environment |
| Static analysis | Ruff, ESLint, TypeScript | Source code |
| Build verification | Vite and Docker | Generated application artifacts |

### Staged verification results

| Verification group | Latest staged result |
|---|---|
| Backend non-dataset tests | 90 passed |
| Backend dataset tests | 109 passed |
| Frontend integration tests | 31 passed |
| SEO unit tests | 33 passed |
| Deferred rendering browser tests | 6 passed |
| Generated HTML verification | 12 documents verified |
| HTTP routing verification | 11 checks passed |
| Structured-data browser lifecycle | 4 route checks passed |
| JavaScript-disabled localized pages | 10 routes passed |
| JavaScript-disabled 404 | Passed |
| Production database restoration | Passed |
| Production API readiness | Passed |

These results were collected during separate development
checkpoints. Some groups are subsets of larger suites.

Do not sum these values as a consolidated test count.

Final complete regression results will be recorded after
the delivery verification run.

### Backend security regression

Additional backend verification covers:

- Restricted database reader permissions.
- Database resource policies.
- Safe operational error responses.
- Readiness behavior during simulated database failures.
- Preservation of analytical behavior after security changes.

### Frontend unit verification

Frontend unit tests cover:

- URL filter parsing and normalization.
- Category and crop selection.
- Year-range and comparison policies.
- Production and land analytical transformations.
- Numeric and missing-value semantics.
- Geographic classification scales.
- CSV serialization and formula safeguards.
- Public site origin validation.
- Localized sitemap generation.
- JSON-LD structured-data generation.

### Frontend API integration

The integration suite uses the populated local development
database through the running FastAPI service.

Tests verify selected production and land series,
geometry identifiers, ranking consistency, classification
behavior and analytical transformations.

The suite does not exhaustively test every crop,
province and year combination.

### Browser end-to-end verification

Playwright tests exercise:

- Application navigation.
- Turkish and English language switching.
- Preservation of supported URL filters.
- Responsive mobile layouts.
- Loading, error and retry behavior.
- Production and land CSV exports.
- Deferred visualization activation.
- Keyboard interaction and focus behavior.

Chromium verification does not establish complete
cross-browser or assistive-technology compatibility.

### Production verification

Local production checks include:

- Database restoration and reference counts.
- Backend readiness.
- Container and network isolation.
- Nginx configuration validation.
- HTTP security headers.
- API rate limiting.
- Compressed geographic responses.
- Browser Content Security Policy compatibility.
- Localized static metadata.
- HTTP status and redirect behavior.
- JavaScript-disabled alternative content.

Several production and SEO checks were executed as
ad hoc terminal scripts rather than persistent test files.

### Reproduce backend verification

From the repository root:

```bash
uv sync --locked
uv run ruff check backend scripts tests

docker compose -f compose.test.yaml down
docker compose -f compose.test.yaml up -d --wait database
bash scripts/db/init_test_db.sh
```

Run isolated tests:

```bash
DB_HOST=127.0.0.1 DB_PORT=5434 POSTGRES_DB=agro_metric_test POSTGRES_USER=agro_metric_test POSTGRES_PASSWORD=local_test_only API_DB_USER=agro_metric_reader API_DB_PASSWORD=local_test_reader_only uv run pytest -m "not dataset" --strict-markers -q
```

Remove the disposable test environment:

```bash
docker compose -f compose.test.yaml down
```

With the original development database and required artifacts:

```bash
uv run pytest -m dataset --strict-markers -q
```

### Reproduce frontend verification

From the frontend directory:

```bash
npm ci
npm run lint
npm run test
npm run build
```

With the populated development database and FastAPI running
on port 8000:

```bash
npm run check:api
npm run test:integration
npx playwright install chromium
npm run test:e2e
```

### Continuous integration scope

The existing GitHub Actions workflow verifies backend
quality and isolated integration behavior.

A separate frontend CI job is configured to execute
ESLint, Vitest, TypeScript checks and the Vite build.

Remote verification of the expanded workflow is pending.

Original-dataset integration and browser suites currently
require local data and are not part of the existing CI workflow.

### Remaining verification limitations

- Final consolidated local regression passed on 2026-12-21.
- Statement and branch coverage percentages are not measured.
- Full independent statistical reconciliation is incomplete.
- Independent security and code review are incomplete.
- Real assistive-technology testing remains incomplete.
- Public hosting, TLS and concurrent workload checks are pending.
- External structured-data validation is pending.
- Some production checks require persistent automation.
- Clean-host installation and backup recovery need verification.
- Automated branch protection is not enforced.

## Final consolidated verification — 2026-12-21

| Test suite | Passed | Failed | Duration |
|---|---:|---:|---:|
| Backend unit and isolated integration | 90 | 0 | 1.18 s |
| Backend dataset regression | 109 | 0 | 1.29 s |
| Frontend unit | 284 | 0 | 0.243 s |
| Frontend API integration | 31 | 0 | 0.299 s |
| Playwright Chromium E2E | 33 | 0 | 33.7 s |
| Total | 547 | 0 | 36.712 s |

Durations exclude dependency installation, database setup
and application build time.

Additional verification:

- Ruff and ESLint passed.
- Generated TypeScript API contracts match OpenAPI.
- TypeScript compilation and Vite production build passed.
- All 19 local production HTTP checks passed.
- All ten localized pages returned the expected metadata.
- Production health and database readiness passed.
- Production overview retained all 624,753 observations.
- Isolated test database cleanup completed successfully.

The subsequent favicon-only correction passed the production
frontend rebuild, Nginx validation, SVG response, legacy
redirect and Turkish/English HTML reference checks.

The complete automated suite was executed before that
static-asset correction. Targeted verification was performed
after the correction.

Remote CI, independent review and public deployment
verification remain outstanding.
