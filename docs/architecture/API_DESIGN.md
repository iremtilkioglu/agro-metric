# Agro Metric — API Design

Updated: 2026-12-15 | Status: metadata, analytics and spatial APIs implemented locally

## Architecture

FastAPI 0.168.1, Uvicorn 0.57.0, Pydantic 2.14.4, Psycopg 3.3.10 and psycopg-pool 3.3.4. A modular monolith separates routes, response schemas and SQL repositories. Analytics and spatial modules include a service layer for business rules and orchestration. Metadata routes access repositories directly. FastAPI lifespan opens a synchronous pool and closes it on shutdown. Sync endpoints use pooled connections; min 2, max 5, acquisition timeout 5 seconds, connect timeout 5 seconds, startup wait 10 seconds. Startup fails if the pool cannot open. The synchronous startup/close calls may block the event loop during lifecycle transitions. The API uses existing local database credentials and default read-only transactions, not a least-privilege role.

```mermaid
flowchart LR
    UI[Future React client] --> API[FastAPI router]
    API --> SVC[Analytics / Spatial services]
    SVC --> REP[Repository]
    API --> REP
    REP --> POOL[Psycopg pool]
    POOL --> DB[(PostgreSQL / PostGIS)]
    REP --> SCHEMA[Pydantic response]
    SCHEMA --> API
```

## Implemented HTTP contract

Base URL: `http://127.0.0.1:8000`. Documentation: `/docs`, `/redoc`, `/openapi.json`. All implemented business endpoints are GET. No authentication is implemented; local loopback development only.

| Path | Query parameters | Successful response | Observed cardinality |
|---|---|---|---:|
| `/` | none | ApiInfo object | 1 |
| `/api/v1/health` | none | HealthResponse object | 1 |
| `/api/v1/ready` | none | ReadinessResponse object | 1 |
| `/api/v1/metadata/provinces` | none | ProvinceResponse[] | 81 |
| `/api/v1/metadata/crops` | optional category | CropResponse[] | 235 unfiltered |
| `/api/v1/metadata/categories` | none | CategoryResponse[] | 3 |
| `/api/v1/metadata/indicators` | none | IndicatorResponse[] | 14 |
| `/api/v1/metadata/years` | none | integer[] | 10 |
| `/api/v1/analytics/overview` | none | AnalyticsOverviewResponse | 1 |
| `/api/v1/analytics/land-trend` | year_start, year_end, province_code | LandTrendResponse | 1-10 annual points |
| `/api/v1/analytics/production-trend` | crop_code, year_start, year_end, province_code | ProductionTrendResponse | 1-10 annual points |
| `/api/v1/analytics/province-ranking` | crop_code, year, limit | ProvinceRankingResponse | 0-81 ranked provinces |
| `/api/v1/analytics/production-map` | crop_code, year | ProductionMapResponse | 81 registered provinces |
| `/api/v1/spatial/provinces` | none | ProvinceFeatureCollection | 81 features |

### Response models

| Model | Fields and types |
|---|---|
| ApiInfo | name: string, version: string, status: literal running |
| HealthResponse | status: literal ok |
| ReadinessResponse | status: ok or unavailable; database: connected or disconnected |
| ProvinceResponse | province_code: two-digit string, province_name: string |
| CropResponse | crop_code, crop_name, category_code, category_name: strings |
| CategoryResponse | category_code, category_name: strings |
| IndicatorResponse | indicator_code, indicator_name, unit_code, unit_name: strings; requires_crop: boolean |

Province codes 01–81 are not numbers. Province metadata does not include geometry. Crops sort by name then code; provinces sort by code; categories and indicators sort by code; years sort descending. Category is optional and restricted to cereals, fruits or vegetables (96, 81, 58 products). An invalid category yields 422. SQL parameters are bound rather than interpolated. Years are queried from observations. Indicator names/category labels are English; crop and province names retain source labels. Translation policy remains open.

### Response semantics

Health checks process availability only. Readiness executes SELECT 1 against the database: success 200, database failure 503 with status unavailable and database disconnected. Metadata database exceptions are mapped to 503 with detail Database unavailable. Current metadata error mapping is broad and may also classify programming errors as unavailable; refine before production. The readiness Swagger 503 example is misleading because the same schema serves both statuses; correct examples and test failure paths later. No live database failure test has been recorded. FastAPI validates invalid category requests with 422. No pagination is implemented for the small metadata lists.

## Frontend integration contract

Use metadata to populate dynamic filters, preserve string identifiers, and conditionally show crop selection based on requires_crop. Handle loading, success, empty and failure states separately. Inspect actual Server response in Swagger rather than treating Example Value as live data. API URL/proxy, CORS, TypeScript client design and visual identity are undecided. No React implementation exists at this checkpoint.

## Analytics contracts

The API exposes 14 application GET routes, excluding
framework-generated documentation routes.

### Request parameters

| Parameter | Validation | Default |
|---|---|---|
| crop_code | Required for crop analytics; 1-255 characters | None |
| province_code | Optional string, 01-81 | National scope |
| year_start | Integer, 2016-2025 | 2016 |
| year_end | Integer, 2016-2025 | 2025 |
| year | Integer, 2016-2025 | 2025 |
| limit | Ranking only; integer, 1-81 | 10 |

Year ranges are inclusive. Reversed ranges return HTTP 422.
Unknown crop or province identifiers return HTTP 404.
Database operational failures return HTTP 503.

A valid crop without observations returns HTTP 200,
rather than being treated as an unknown crop.

### Overview

Returns reference counts, temporal coverage, observation
counts and numeric data coverage.

Local snapshot: 624,753 observations, including
253,285 reported positive values, 14,066 explicit zeros
and 357,402 missing values.

Numeric coverage: 42.79%.

### Land trend

Returns annual total agricultural area in decares and
hectares for national or provincial scope.

One hectare equals ten decares.

Requested years are preserved even when observations
are unavailable.

### Production trend

Returns annual reported crop production in tonnes,
observation status counts, numeric coverage and
annual percentage change.

Annual change is calculated only when both consecutive
years have complete numeric coverage and the previous
value is nonzero.

The first requested year has no annual change value.

### Province ranking

Ranks provinces with numeric production observations
using SQL RANK in descending production order.

Equal production values receive equal ranks.
Province code provides deterministic ordering within ties.
The limit restricts returned rows, not national statistics.

Production shares use the sum of all reported numeric
production values, not the limited ranking result.

### Production map

Returns one analytical record per registered province.

| Status | Production value | Meaning |
|---|---|---|
| REPORTED | Positive | Reported production |
| ZERO | 0 | Explicit zero production |
| MISSING | null | Observation exists without a numeric value |
| ABSENT | null | Observation does not exist |

Missing and absent values have null ranks and shares.
A zero national total produces null percentage shares.

National coverage uses an expected denominator of
81 provinces. Provincial trends use a denominator of one.

Partial national totals must not be presented as
complete national production.

## Spatial contract

GET /api/v1/spatial/provinces returns a GeoJSON
FeatureCollection with MultiPolygon geometries.

Each feature includes province_code and province_name
in its properties object.

Geometries use WGS84 longitude/latitude coordinates
and are returned in province code order.

The current HTTP content type is application/json.

The spatial endpoint preserves the stored geometry detail.
Geometry simplification is deferred pending frontend
performance and shared-boundary evaluation.

### Frontend map integration

1. Load province geometries when initializing the map.
2. Request production-map data for the selected crop/year.
3. Join analytical records and features by province_code.
4. Update map styling when analytical filters change.

Do not repeatedly fetch unchanged geometries when
only agricultural filters change.

Geometry and analytical data are intentionally separated
to reduce repeated network transfers.

## Remaining scope and limitations

- Dedicated data quality and coverage endpoints.
- React frontend, mapping library selection and CORS.
- Shared analytics coverage models and SQL reuse.
- Centralized validation constants and error handling.
- Least-privilege database credentials.
- Authentication and production security configuration.
- HTTP compression and caching evaluation.
- Repeated performance and concurrent workload testing.
- Browser-based end-to-end verification.

The API version 1.0.0 identifies the configured service
contract, not the release maturity of the project.

Local verification does not establish production readiness.
