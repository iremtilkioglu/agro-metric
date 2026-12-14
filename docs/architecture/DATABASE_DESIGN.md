
# Agro Metric — Database Design

Version: 1.1
Date: 2026-12-14
Status: Implemented local V1 baseline

## 1. Objective

Design a relational and geospatial database for agricultural
statistics covering Türkiye's 81 provinces between 2016 and 2025.

The database must support analytical queries, spatial visualization,
data quality monitoring and traceable data ingestion.

## 2. Technology Stack

- PostgreSQL
- PostGIS
- SQL
- Python ETL
- FastAPI

## 3. Architectural Approach

The database follows a normalized relational model inspired
by analytical star schemas.

The observations table represents the central fact table.
Reference tables provide geographic, agricultural and
measurement dimensions.

## 4. Validated Dataset Baseline

| Metric | Count |
|---|---:|
| Agricultural CSV files | 24 |
| Geographic source files | 1 |
| Provinces | 81 |
| Years | 10 |
| Crop categories | 3 |
| Unique crop codes | 235 |
| Cross-category crop code overlaps | 0 |
| Indicator types | 14 |
| Measurement units | 5 |
| Potential observations | 624753 |
| Positive observations | 253285 |
| Explicit zero observations | 14066 |
| Missing observations | 357402 |
| Valid numeric observations | 267351 |
| Valid processed geometries | 81 |

## 5. Database Entities

### provinces

Stores province identifiers, names, geographic attributes
and validated polygonal boundaries.

Geometry target: MultiPolygon with SRID 4326.

### crop_categories

Stores agricultural crop classifications:

- cereals
- fruits
- vegetables

### crops

Stores source crop codes, crop names and category references.

Source crop codes are unique within the validated V1 dataset.
Each crop belongs to one category in V1.

### units

Stores standardized measurement units:

- da
- t
- count
- kg/da
- kg/tree

### indicators

Stores indicator definitions and their associated units.

Yield indicators are separated into area-based and
tree-based yield measurements.

### data_sources

Stores source organizations, reference URLs,
license information and attribution requirements.

### source_files

Stores source file identities, checksums,
dataset periods and source references.

### etl_runs

Records data processing operations, timestamps,
execution status and processing metadata.

### observations

Stores province-level agricultural measurements
and their source references.

## 6. Observation Grain

An observation describes a single agricultural indicator
for a specific province, year and applicable crop.

Land indicators do not require crop identifiers.

The implemented key is UNIQUE NULLS NOT DISTINCT (province_code, year, crop_id, indicator_id). V1 stores one active observation per key; revision handling remains open.

## 7. Missing Value Policy

All 624753 potential observation cells were retained in the V1 database.

- REPORTED: Positive numeric observation.
- ZERO: Explicit numerical zero.
- MISSING: Empty source observation represented by SQL NULL.

Invalid and negative observations must not be accepted
into the production observation table.

Missing values must never be silently converted to zero.

## 8. Numeric Precision

Agricultural observations use PostgreSQL NUMERIC.

Binary floating-point types are avoided for source
measurements requiring exact decimal representation.

## 9. Geographic Data Policy

- Preserve raw geographic source files.
- Load validated processed geometries.
- Convert Polygon geometries to MultiPolygon where required.
- Preserve province identifiers and source attribution.
- Use spatial indexes for geographic queries.

Coordinate-based area values must not be interpreted
as square kilometres.

## 10. Data Integrity

The database implements:

- Primary keys
- Foreign keys
- Unique constraints
- Valid observation status rules
- Non-negative numerical values
- Required reference relationships
- Geographic SRID and geometry type constraints

## 11. Indexing Strategy

Initial indexes support:

- Province-based filtering
- Year-based filtering
- Crop-based filtering
- Indicator-based filtering
- Geographic queries using GiST indexes

Additional indexes will be evaluated using query plans
and measured performance.

## 12. Source Provenance

Source identity and ETL execution history must remain
traceable for imported observations.

Raw source files must not be modified during ingestion.

## 13. Design tasks and remaining work

Completed: identity audit (624,753 unique keys), crop identity consistency (235 codes), nullable uniqueness, six migrations, two seeds, reference loading, atomic first-load COPY and 12 database integration tests.

Open: source revision/replacement policy; migration tracking; independent test database; separate least-privilege API role; abrupt ETL failure recovery; geometry-to-file FK; immutable indicator applicability or an update-side enforcement rule; full source-value reconciliation; redistribution permissions.

## 14. Architecture Status

The PostgreSQL 17.12/PostGIS 3.7.0 schema and ingestion pipeline are implemented and locally tested. This is a development baseline, not a production deployment.

## 15. Implemented schema and operational details

Migrations 001–006 enable PostGIS, create reference and provenance tables, create observations and its crop-validation trigger, add seven explicit indexes and create four ordinary views. See the migration files for authoritative DDL. `provinces.geom` is geometry(MultiPolygon,4326), checked for validity and non-emptiness. The 14 indicators reference fixed measurement units and have requires_crop. Observations store exact NUMERIC values, raw text and original breakdown; CHECK constraints distinguish positive, zero and missing values, reject non-finite values, and restrict years to 2016–2025. Foreign keys use RESTRICT on deletion. The trigger enforces crop applicability on observation writes but does not protect against changes to indicator definitions.

Source files are uniquely identified by (source_id, relative_path, sha256). ETL runs track status, timestamps, counts and JSONB metadata. Initial observation loading is a single transaction and refuses existing observations. Failed runs are logged separately for caught exceptions; crash recovery is not implemented.

Explicit indexes: idx_provinces_geom (GiST), idx_crops_category, idx_indicators_unit, idx_observations_indicator_year, idx_observations_crop_indicator_year, idx_observations_file, idx_observations_run. Primary and unique constraints create additional indexes. Views: vw_agricultural_observations, vw_data_coverage, vw_national_production, vw_province_geometries. National production exposes incomplete coverage rather than imputing zero. The 81-province denominator is V1-specific.

Docker uses a dedicated named volume and loopback port 5433 (container 5432), native ARM64. The API uses a separate pool configuration but the same local database credentials, with default_transaction_read_only enabled. This setting is not an authorization boundary. No production security, backup or restore workflow has been verified.
