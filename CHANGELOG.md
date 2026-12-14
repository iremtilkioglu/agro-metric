# Changelog

## [0.1.0] — Proposed initial checkpoint — 2026-12-14

Not yet committed or published at the time this document was prepared.

### Added

- Local uv-managed Python environment, source inventory, CSV metadata parsing, long-format normalization and Decimal classification.
- Geographic validity audit and controlled Mersin geometry repair.
- Native ARM64 Docker database image, PostgreSQL/PostGIS schema, six migrations, two seeds, seven explicit indexes and four views.
- Source fingerprints, crop and province loaders, preflight validation, transactional COPY ingestion and ETL run tracking.
- SQL coverage, agricultural land trend, reconciliation and initial benchmark queries.
- FastAPI application lifecycle, connection pool, system/metadata endpoints and Pydantic schemas.
- Pipeline, database and API regression tests; 58 passed locally.
- Technical documentation and local Git initialization.

### Changed / fixed

- Preserve explicit zero separately from missing values; retain all potential observation cells.
- Normalize province codes and database geometries.
- Correct Python module import configuration for pytest, schema indentation and Ruff findings.
- Replace deprecated httpx TestClient dev dependency with httpx2; final test run without warnings.
- Add uv to user shell PATH; no confirmed resolution of VS Code package refresh warning.

### Known limitations

Source licensing, source version replacement, full row-level reconciliation, automated migration tracking, least-privilege API credentials, isolated integration tests, CI, repeated benchmarks and production hardening are open. Analytics/spatial/quality HTTP APIs and frontend are not implemented. No release tag or remote push is confirmed.
