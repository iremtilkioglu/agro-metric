# Agro Metric — API Design

Date: 2026-12-14 | Baseline: v0.1.0 (proposed release) | Status: metadata implemented locally

## Architecture

FastAPI 0.168.1, Uvicorn 0.57.0, Pydantic 2.14.4, Psycopg 3.3.10 and psycopg-pool 3.3.4. A modular monolith separates routes, response schemas and SQL repositories. The service directory is reserved for future business logic; it is not yet an implemented service layer. FastAPI lifespan opens a synchronous pool and closes it on shutdown. Sync endpoints use pooled connections; min 2, max 5, acquisition timeout 5 seconds, connect timeout 5 seconds, startup wait 10 seconds. Startup fails if the pool cannot open. The synchronous startup/close calls may block the event loop during lifecycle transitions. The API uses existing local database credentials and default read-only transactions, not a least-privilege role.

```mermaid
flowchart LR
    UI[Future React client] --> API[FastAPI router]
    API --> REP[Repository]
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

## Next scope (proposed, not implemented)

Analytics overview, land trend, timeseries, rankings and distribution; spatial geometry/choropleth; data coverage API. Define request and response schemas, value precision/serialization, missingness semantics, applicable indicator filters and tests before exposing results. Authentication, least-privilege roles, request limits, logging/observability, API error normalization, HTTP benchmarks, isolated tests and deployment configuration remain open. API version 1.0.0 is the currently configured service identifier, not the release maturity of the project.
