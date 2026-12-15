# Changelog

## [Unreleased]

Development checkpoint: 2026-12-15.

### Added

- Analytics overview endpoint with dataset statistics
  and numeric coverage.
- National and provincial agricultural land trend API.
- Crop production trend API with conservative annual
  percentage change calculations.
- Provincial production ranking with competition ranks
  and reported-production shares.
- Province GeoJSON FeatureCollection endpoint.
- Production-map endpoint with explicit missingness states.
- Typed analytical and spatial response schemas.
- Dedicated analytics and spatial service modules.
- Isolated PostgreSQL/PostGIS integration test database.
- Synthetic observations and geometry fixtures.
- Test environment guards and pytest test groups.
- GitHub Actions automated linting and integration tests.
- Six architecture decision records.
- Geometry simplification experiments and initial
  HTTP response measurements.

### Changed

- Separate geometry retrieval from analytical map values.
- Preserve missing and absent observations separately
  in analytical map responses.
- Suppress annual percentage change when numeric
  coverage is incomplete or the previous value is zero.
- Calculate ranking shares before applying result limits.
- Extend research, methodology, API, testing and
  performance documentation.
- Update README with isolated test reproduction
  instructions.

### Verification

- 22 unit tests passed locally.
- 30 isolated integration tests passed locally.
- 109 dataset regression tests passed locally.
- Total: 161 passing tests across separate test runs.
- Ruff reported all checks passed.
- Initial CI pull request passed and was merged.
- Spatial analytics remote CI verification is pending.
- 81 province geometries remain individually valid.
- Ranking and production-map consistency verified locally.

### Known limitations

- React frontend and interactive map are pending.
- Mapping library and choropleth classification
  remain undecided.
- Advanced analytical indicators remain pending.
- Source redistribution and derivative-data obligations
  require further review.
- Independent statistical reconciliation and expert
  code review remain incomplete.
- Browser end-to-end tests and code coverage
  measurements are not implemented.
- Repeated and concurrent performance measurements
  remain pending.
- Automated migration tracking and least-privilege
  database credentials remain open.
- No production deployment or release tag is established.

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
