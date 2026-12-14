# Agro Metric — Testing and Verification Report

Date: 2026-12-14 | Local ARM64 development baseline

## Results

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

## Reproduction

From the project root, with uv installed and the local dataset/database initialized:

```bash
uv sync --locked
uv run ruff check backend scripts tests
uv run pytest -q
uv run pytest tests/test_api_metadata.py -v
uv run pytest tests/test_database_integrity.py -v
```

Pytest configuration in pyproject.toml sets pythonpath to the project root and testpaths to tests. The suite is not hermetic: pipeline tests require local data or generated artifacts, and API/database integration tests require the loaded snapshot. A fresh public clone without datasets cannot run the full suite successfully.

## Additional validation

- 25 source files registered; repeat registration inserted zero additional records.
- 624,753 unique observation identities; 235 distinct crop codes; no cross-category overlap.
- 365 reference records, 624,753 observations, 267,351 numeric values.
- 810/810 exact SQL land reconciliations; zero discrepancy.
- 81/81 valid, non-empty MultiPolygon geometries with SRID 4326.
- Four initial SQL execution plans captured; see DATABASE_PERFORMANCE.md.
- Swagger manually exercised system and metadata routes, including fruits category (81 records).

## Limitations and next work

No coverage percentage has been measured. No isolated test database, public-data-free CI, browser E2E tests, API failure-path tests, concurrency or repeated performance tests yet. The negative tests establish selected rejection behaviors, not every constraint permutation (including duplicate null-crop keys and forbidden crop on land indicators). Full row-level reconciliation and geographic topology/accuracy checks remain open. Results are developer-provided local terminal evidence; documentation review did not independently rerun tests or inspect the entire source repository.
