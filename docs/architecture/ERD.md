
# Agro Metric — Entity Relationship Diagram

Version: 1.1
Date: 2026-12-14
Status: Implemented logical model (key fields)

```mermaid
erDiagram

    CROP_CATEGORIES ||--o{ CROPS : classifies
    UNITS ||--o{ INDICATORS : measures
    DATA_SOURCES ||--o{ SOURCE_FILES : provides

    PROVINCES ||--o{ OBSERVATIONS : contains
    CROPS |o--o{ OBSERVATIONS : describes
    INDICATORS ||--o{ OBSERVATIONS : defines
    SOURCE_FILES ||--o{ OBSERVATIONS : supplies
    ETL_RUNS ||--o{ OBSERVATIONS : imports

    PROVINCES {
        varchar province_code PK
        text province_name UK
        integer district_count
        numeric source_area_km2
        numeric center_lat
        numeric center_lon
        varchar nuts3 UK
        text wikidata_id
        bigint osm_id UK
        geometry geom
    }

    CROP_CATEGORIES {
        bigint category_id PK
        text category_code UK
        text category_name
    }

    CROPS {
        bigint crop_id PK
        bigint category_id FK
        text crop_code UK
        text crop_name
    }

    UNITS {
        bigint unit_id PK
        text unit_code UK
        text unit_name
        text description
    }

    INDICATORS {
        bigint indicator_id PK
        bigint unit_id FK
        text indicator_code UK
        text indicator_name
        boolean requires_crop
        text description
    }

    DATA_SOURCES {
        bigint source_id PK
        text source_code UK
        text source_name
        text source_url
        text license
        text attribution
        text description
        timestamptz created_at
    }

    SOURCE_FILES {
        bigint file_id PK
        bigint source_id FK
        text filename
        text relative_path
        varchar sha256
        text file_format
        text dataset_category
        bigint size_bytes
        smallint period_start
        smallint period_end
        timestamptz registered_at
    }

    ETL_RUNS {
        bigint run_id PK
        text pipeline_name
        text pipeline_version
        timestamptz started_at
        timestamptz completed_at
        text status
        bigint records_read
        bigint records_inserted
        bigint records_rejected
        text error_message
        jsonb metadata
    }

    OBSERVATIONS {
        bigint observation_id PK
        varchar province_code FK
        bigint crop_id FK
        bigint indicator_id FK
        bigint file_id FK
        bigint run_id FK
        smallint year
        numeric value
        text value_status
        text raw_value
        text original_breakdown
        timestamptz created_at
    }
```

## Relationship Notes

- Each crop belongs to one category in V1.
- Each indicator has one standardized measurement unit.
- Each observation belongs to one province.
- Crop references are nullable for agricultural land indicators.
- Each observation retains its source file reference.
- ETL run references provide ingestion traceability.
- Geometry storage uses PostGIS.
- Observation uniqueness: (province_code, year, crop_id, indicator_id), NULLS NOT DISTINCT.
- Source file version uniqueness: (source_id, relative_path, sha256).
- Crop applicability is validated by an observation trigger.
- Province geometries have no direct source-file foreign key yet.
- Version replacement policy remains open.
- Diagram omits detailed CHECK constraints and defaults; migrations are authoritative.
