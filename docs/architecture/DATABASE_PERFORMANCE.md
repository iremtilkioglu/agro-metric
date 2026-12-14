
# Agro Metric — Database Performance Report

## 1. Report Metadata

- Date: 2026-12-14
- Project: Agro Metric V1
- Environment: Local development
- Architecture: ARM64
- Database: PostgreSQL 17.12
- Spatial extension: PostGIS 3.7.0
- Python: 3.12.16
- Container runtime: Docker Engine 29.10.1

## 2. Dataset Characteristics

| Metric | Result |
|---|---:|
| Total observations | 624,753 |
| Numeric observations | 267,351 |
| Missing observations | 357,402 |
| Provinces | 81 |
| Crops | 235 |
| Indicators | 14 |
| Measurement units | 5 |
| Agricultural source files | 24 |
| Total registered source files | 25 |
| Temporal coverage | 2016-2025 |

## 3. Database Architecture

- 9 application tables
- 6 schema migration files
- 4 analytical and spatial views
- 7 explicitly created secondary indexes
- B-tree indexes for relational and analytical queries
- GiST index for spatial geometries
- Foreign key and check constraints
- NULL-aware observation uniqueness
- Crop applicability validation trigger

## 4. ETL Performance

| Metric | Result |
|---|---:|
| ETL run ID | 1 |
| Execution status | SUCCESS |
| Records read | 624,753 |
| Records inserted | 624,753 |
| Records rejected | 0 |
| End-to-end elapsed time | 11.83 seconds |
| Database run duration | 11.805205 seconds |
| Approximate throughput | approximately 52,811 records/second |

The ingestion pipeline uses PostgreSQL COPY with
transactional rollback protection.

The reported elapsed time includes source processing,
normalization, fingerprint verification, value parsing,
database insertion, and count reconciliation.

## 5. Storage Metrics

| Metric | Size |
|---|---:|
| Total database | 187 MB |
| Observations table | 105 MB |
| Observation indexes | 63 MB |
| Total observations relation | 169 MB |

These measurements exclude Docker image storage,
external source files, and backups.

## 6. Query Performance

Benchmarks were executed using:

    EXPLAIN (ANALYZE, BUFFERS)

Database statistics were refreshed using ANALYZE
before benchmarking.

| Query | Planning (ms) | Execution (ms) |
|---|---:|---:|
| Dataset overview | 0.391 | 47.523 |
| National production | 1.309 | 23.655 |
| Provincial historical analysis | 0.175 | 0.312 |
| Spatial intersection | 7.505 | 0.621 |

## 7. Execution Plan Findings

### Dataset Overview

PostgreSQL selected a parallel sequential scan
with two launched workers.

This is appropriate for aggregation across the
entire observations table.

### National Production

The following index was used:

    idx_observations_indicator_year

The execution plan processed 18,954 observations
and aggregated 234 crop groups.

Memoize nodes reduced repeated dimension lookups.

### Provincial Historical Analysis

The following unique index was used:

    uq_observation_identity

The query returned ten annual observations.

### Spatial Intersection

The following GiST index was used:

    idx_provinces_geom

The query returned nine intersecting provinces.

This confirms index utilization for the tested
spatial intersection workload.

## 8. Quality Assurance

| Validation | Result |
|---|---|
| Automated tests | 58 passed (final run 1.02 s, no warnings) |
| API integration tests | 12 passed |
| Database integration tests | 12 passed |
| Ruff linting | All checks passed |
| Valid province geometries | 81/81 |
| Agricultural land reconciliation | 810/810 |
| Maximum land discrepancy | 0.0 da |
| ETL record count reconciliation | PASS |

## 9. Limitations

- Performance measurements represent a single run.
- Cache effects have not been isolated.
- Concurrent workload testing has not been performed.
- API and network latency are not included.
- Integration tests depend on a populated local database.
- Query planner cardinality estimates require further review.
- Index maintenance overhead has not been benchmarked.
- Geographic validity does not establish boundary accuracy.

## 10. Future Improvements

- Repeat benchmarks and calculate median and p95 latency.
- Evaluate query planner estimation accuracy.
- Introduce an isolated integration test database.
- Implement automated migration tracking.
- Measure API-level response latency.
- Evaluate concurrent workloads.
- Review index usage after frontend integration.

## 11. Conclusion

The initial Agro Metric database implementation
successfully ingested and validated 624,753 agricultural
observations and 81 provincial geometries.

The tested analytical and spatial queries demonstrate
functional index utilization and promising local
execution performance.

Further benchmarking is required before making
production-level performance claims.

## 12. Benchmark interpretation and follow-up

The general aggregation scanned 624,753 rows with two workers and leader participation. The national production query used a bitmap scan of idx_observations_indicator_year; it processed 18,954 rows and 234 crop groups for 2025. Provincial history used uq_observation_identity (estimated 541 rows, actual 10). Spatial intersection used idx_provinces_geom and returned nine rows. The spatial planning time (7.505 ms) exceeded execution time (0.621 ms). These observations confirm specific index usage, not universal speedups or production SLAs. No baseline without indexes, repeated samples, concurrent load or HTTP timing was measured. Storage figures are PostgreSQL-reported rounded sizes; they are not Docker disk usage. The final test count includes API integration and is not itself a latency benchmark.
