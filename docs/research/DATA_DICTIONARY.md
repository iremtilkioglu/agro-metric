
# Data Dictionary

## 1. Document Information

- Project: Agro Metric
- Target version: 1.0.0
- Document version: 0.3
- Created: 2026-12-12
- Last updated: 2026-12-14
- Status: Implemented ETL and database dictionary

## 2. Purpose

This document defines the structure, meaning, data types,
measurement units, and validation requirements of the datasets
used by Agro Metric.

Raw source structures and implemented normalized structures
are documented separately.

## 3. Naming Conventions

- Database and API fields use English names.
- Database column names use snake_case.
- Original source files remain unchanged.
- Source identifiers and product codes are preserved.
- Geographic identifiers are standardized before integration.
- Measurement units are explicitly documented.

## 4. DS-001 — Administrative Boundaries

### 4.1 Raw Dataset

- Format: GeoJSON
- Structure: FeatureCollection
- Geographic level: Province
- Coordinate reference system: WGS 84 (EPSG:4326)
- Geometry types: Polygon, MultiPolygon

### 4.2 Source Fields

| Field | Source type | Description |
|---|---|---|
| il_kodu | String | Province plate code |
| il_adi | String | Turkish province name |
| ilce_sayisi | Integer | Number of districts |
| alan_km2 | Decimal | Geographic area in square kilometers |
| merkez_lat | Decimal | Reference latitude |
| merkez_lon | Decimal | Reference longitude |
| nuts3 | String | NUTS 3 statistical region code |
| wikidata | String | Wikidata entity identifier |
| osm_id | Integer | OpenStreetMap identifier |
| geometry | Object | Province boundary geometry |

### 4.3 Implemented PostgreSQL Fields

| Field | PostgreSQL type | Source |
|---|---|---|
| province_code | VARCHAR(2) | il_kodu |
| province_name | TEXT | il_adi |
| district_count | INTEGER | ilce_sayisi |
| source_area_km2 | NUMERIC | alan_km2 |
| center_lat | NUMERIC | merkez_lat |
| center_lon | NUMERIC | merkez_lon |
| nuts3 | VARCHAR(5) | nuts3 |
| wikidata_id | TEXT | wikidata |
| osm_id | BIGINT | osm_id |
| geom | GEOMETRY(MultiPolygon,4326) | geometry |

These types reflect migration 002 as applied locally.

### 4.4 Validation Rules

- Province codes must be unique.
- Province names must not be empty.
- Province codes must contain two digits.
- Geographic coverage must include all 81 provinces.
- Geometries must not be empty.
- Geometries must pass spatial validity checks.
- Latitude must be between -90 and 90.
- Longitude must be between -180 and 180.
- Geographic area must be positive.

Processed GeoJSON currently retains 62 Polygon and 19 MultiPolygon features. All 81 database geometries were converted to MultiPolygon and validated in PostGIS. Source `alan_km2` is retained, not recalculated.

## 5. DS-002 — Cereals and Other Field Crops

### 5.1 Raw Dataset

- Source: TÜİK MEDAS
- Format: CSV
- Encoding: UTF-8 with BOM
- Delimiter: Pipe character (|)
- Layout: Pivot table
- Frequency: Annual
- Geographic level: Province
- Temporal coverage: 2016–2025

### 5.2 Raw File Structure

| Source element | Description |
|---|---|
| Ölçüm | Statistical dataset category |
| Kırılım | Combined indicator, product code, product name and unit |
| Yıl | Reference year |
| Province columns | Values associated with individual provinces |

Province headers contain both province names and plate codes.

Examples:

- Adana-1
- İzmir-35
- Konya-42

Example breakdown value:

Ekilen Alan ve 01.11.11.00.00. (Durum Buğdayı) - Dekar

The breakdown field contains multiple pieces of information
that must be extracted during the ETL process.

### 5.3 Available Indicators

| Turkish indicator | Normalized identifier | Unit |
|---|---|---|
| Ekilen Alan | sown_area | da |
| Hasat Edilen Alan | harvested_area | da |
| Verim | area_yield | kg/da |
| Üretim Miktarı | production | t |

### 5.4 Implemented normalized record structure

`normalize_dataset()` returns a 12-column long-format DataFrame, with one row per source indicator-year-province cell, including empty cells.

| Field | Logical type | Description |
|---|---|---|
| dataset_name | String | Original statistical dataset category |
| province_code | String | Two-digit province identifier |
| year | Integer | Reference year |
| crop_code | String / null | Original crop code; null for land |
| crop_name | String / null | Original crop name; null for land |
| indicator_code | String | Standardized indicator identifier |
| indicator_name | String | Original indicator label |
| unit | String | Standardized unit |
| raw_value | String | Original observation text, including empty string |
| original_unit | String | Source unit label |
| original_breakdown | String | Source breakdown label |
| source_file | String | Source CSV filename |

`parse_value()` separately returns `raw_value`, `value` (Decimal or None), `status` and optional `error`. The accepted value, status and raw text are persisted in observations; rejected statuses are not loaded. Source organization is linked through source_files.

The CSV parser recognizes header row index 1 and data beginning at index 4 (zero-based); six inspected exports had 85 columns including an entirely empty trailing column. It removes presentation rows, restores repeated dataset and breakdown labels only, validates years and province-code coverage, and returns 84 columns (3 identifiers + 81 provinces).

### 5.5 Product Code Policy

Product codes must be stored as strings.

Example:

01.11.11.00.00.

Product codes must not be converted to numeric values.

The original code must be preserved, including its formatting.
Any canonical code transformation must be documented.

Product coverage may vary across years.

The product catalog must support newly introduced and
historically discontinued product codes.

## 6. Geographic Data Integration

The administrative boundary dataset and agricultural datasets
use different province code representations.

| Dataset | Original value | Normalized value |
|---|---|---|
| GeoJSON | 01 | 01 |
| TÜİK CSV | Adana-1 | 01 |
| GeoJSON | 35 | 35 |
| TÜİK CSV | İzmir-35 | 35 |

The standardized province code will be used as the primary
geographic matching field.

Province code matching passed for 81/81 provinces. Secondary name validation remains pending.

NUTS 3 codes will be retained for potential integration
with additional statistical datasets.

## 7. Measurement Units

| Unit | Meaning | Conversion |
|---|---|---|
| da | Decare | 1 da = 1,000 m² |
| ha | Hectare | 1 ha = 10 da |
| kg | Kilogram | 1 kg = 0.001 t |
| t | Metric tonne | 1 t = 1,000 kg |
| kg/da | Yield per decare | 1 kg/da = 0.01 t/ha |
| km² | Square kilometer | 1 km² = 100 ha |
| count | Reported number of trees | No conversion |
| kg/tree | Kilograms per bearing tree | Distinct from kg/da |

Original measurement units must be preserved.

Unit conversions must be explicit and reproducible.

## 8. Missing Value Policy

| Source condition | Handling |
|---|---|
| Empty cell | NULL |
| Explicit zero | 0 |
| Invalid numeric value | Flag for validation |
| Missing product-year combination | Unavailable observation |
| Negative agricultural value | Flag for review |

Empty cells must not automatically be interpreted as
zero production.

The statistical meaning of empty values remains subject
to verification against official source metadata.

## 9. Data Integrity Rules

- Preserve original product identifiers.
- Preserve original measurement units.
- Prevent duplicate normalized observations.
- Validate geographic identifiers against the province registry.
- Validate reference years against source file contents.
- Validate indicator and unit compatibility.
- Preserve source provenance.
- Do not silently discard invalid records.
- Do not aggregate overlapping product categories without
  verifying their classification relationships.

## 10. Implemented indicator registry

| Indicator code | Meaning | Unit |
|---|---|---|
| sown_area | Sown area | da |
| harvested_area | Harvested area | da |
| production | Production quantity | t |
| area_yield | Area-based reported yield | kg/da |
| tree_yield | Reported yield per bearing tree | kg/tree |
| orchard_area | Collective orchard area | da |
| bearing_tree_count | Bearing-age tree count | count |
| non_bearing_tree_count | Non-bearing-age tree count | count |
| field_crop_area | Field crop land | da |
| fallow_area | Fallow land | da |
| vegetable_area | Vegetable land | da |
| fruit_crop_area | Fruit, beverage and spice crop land | da |
| ornamental_area | Ornamental plant land | da |
| total_agricultural_area | Reported total agricultural land | da |

The five source units are `Dekar`, `Ton`, `Kg/Dekar`, `Kg/Meyve Veren Ağaç`, `Adet Sayısı`. Other conversion units above are analytical units, not observed source units. All 14 identifiers and five normalized units were observed by `check_metadata.py` across 24 files. The fixed indicator-unit mapping and crop applicability were verified against every normalized source combination before ingestion. Database indicators reference units; observations reference indicators. Independent source semantic verification remains open.

Value statuses: `REPORTED` (positive finite Decimal), `ZERO` (explicit numeric zero), `MISSING` (blank), `INVALID` (unparseable/non-finite), `NEGATIVE` (negative finite Decimal; flagged). Missing product-year combinations are distinct from existing blank cells.

DS-006 climate definitions remain optional V2 work.

## 10.1 Physical observation dictionary

| Column | PostgreSQL type | Semantics |
|---|---|---|
| observation_id | BIGINT identity | Primary key |
| province_code | VARCHAR(2) | Required province FK |
| crop_id | BIGINT, nullable | Crop FK; null for general land indicators |
| indicator_id | BIGINT | Required indicator FK; determines unit |
| file_id | BIGINT | Required source file FK |
| run_id | BIGINT | Required ETL run FK |
| year | SMALLINT | 2016–2025 inclusive |
| value | NUMERIC, nullable | Finite exact decimal; null for missing |
| value_status | TEXT | REPORTED, ZERO, MISSING |
| raw_value | TEXT | Original source value string |
| original_breakdown | TEXT | Original source breakdown label |
| created_at | TIMESTAMPTZ | Insertion timestamp |

All columns except crop_id and value are non-null. The natural key (province_code, year, crop_id, indicator_id) uses UNIQUE NULLS NOT DISTINCT. Indicators contain requires_crop (BOOLEAN); the observation trigger checks crop applicability at insert or relevant update. The six land indicators require no crop; the other eight require a crop. Full raw unit labels remain recoverable from source exports, not separately persisted in observations. See DATABASE_DESIGN.md and ERD.md for dimensions and provenance.

Metadata API returns province and crop codes as strings, years as integers and requires_crop as boolean. Geometry is excluded from the province metadata response. Category and indicator display names are English seed labels; province and crop names preserve the source names.

## 11. Revision History

| Version | Date | Description |
|---|---|---|
| 0.1 | 2026-12-12 | Initial geographic and agricultural data dictionary |
| 0.2 | 2026-12-14 | Document actual normalized schema, indicators, units and status policy |
| 0.3 | 2026-12-14 | Align dictionary with implemented schema and metadata API |
