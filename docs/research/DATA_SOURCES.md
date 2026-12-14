
# Data Sources

## 1. Overview

Agro Metric is an agricultural data intelligence and geospatial
analytics platform that uses real-world datasets to support
regional agricultural analysis and data-driven decision-making.

This document records the origin, coverage, licensing conditions,
and usage limitations of each dataset.

- Project: Agro Metric
- Version: 1.0.0
- Document status: V1 sources acquired and loaded locally; reuse review open
- Created: 2026-12-12
- Last updated: 2026-12-14

## 2. Dataset Registry

| ID | Dataset | Provider | Coverage | Status |
|---|---|---|---|---|
| DS-001 | Administrative boundaries | Rodosto / OpenStreetMap | 81 provinces | Acquired |
| DS-002 | Cereals and other field crops | TÜİK | 2016–2025 | Acquired |
| DS-003 | Fruits and other related crops | TÜİK | 2016–2025 | Acquired |
| DS-004 | Vegetables | TÜİK | 2016–2025 | Acquired |
| DS-005 | Agricultural land | TÜİK | 2016–2025 | Acquired |
| DS-006 | Climate data | To be determined | Pending | Optional |

## 3. DS-001 — Administrative Boundaries

### Source Information

- Provider: Rodosto Technology
- Original source: OpenStreetMap contributors
- Upstream dataset: Geofabrik Turkey extract
- Source date: 2026-09-26
- Acquisition date: 2026-12-12
- Format: GeoJSON
- Coordinate reference system: WGS 84 (EPSG:4326)
- Geographic level: Province
- Expected coverage: 81 provinces

### References

- https://rodostoteknoloji.com/
- https://rodostoteknoloji.com/online-tools/data-sources.html
- https://www.openstreetmap.org/
- https://www.geofabrik.de/

### File Location

`data/raw/geo/turkiye-il-sinirlari_wgs84.geojson`

### License

Open Database License (ODbL) 1.0.

Attribution is required. Public redistribution of derivative
databases must comply with applicable ODbL obligations.

Attribution:

© OpenStreetMap contributors

License references:

- https://www.openstreetmap.org/copyright
- https://opendatacommons.org/licenses/odbl/1-0/

### Intended Usage

- Interactive province-level maps
- Agricultural data visualization
- Spatial queries
- Regional comparisons
- Geographic data integration

### Limitations

- Boundaries are derived from OpenStreetMap.
- They are not official administrative or cadastral boundaries.
- The dataset must not be used for legal boundary determination.
- Raw geometry validation and repair were completed on 2026-12-14. All 81 processed geometries have been loaded into PostGIS and validated.
- The source filename indicates WGS84; the GeoJSON has no explicit CRS member. Coordinates passed a broad Türkiye envelope check, not independent CRS verification.
- The embedded source metadata states OSM data dated 2026-09-26, ODbL 1.0 and © OpenStreetMap contributors. Attribution and license are preserved in the processed file.

## 4. DS-002 — Cereals and Other Field Crops

### Source Information

- Provider: Turkish Statistical Institute (TÜİK)
- Distribution system: MEDAS
- Statistical category: Crop Production Statistics
- Dataset category: Cereals and Other Field Crops
- Acquisition date: 2026-12-12
- Temporal coverage: 2016–2025
- Frequency: Annual
- Geographic level: NUTS 3 / İBBS3
- Expected coverage: 81 provinces
- Format: CSV
- Number of source files: 10

### References

- https://www.tuik.gov.tr/
- https://veriportali.tuik.gov.tr/
- https://biruni.tuik.gov.tr/medas/

### Available Indicators

| Indicator | Original unit |
|---|---|
| Sown area | Decare |
| Harvested area | Decare |
| Yield | Kilogram per decare |
| Production quantity | Ton |

### File Location

`data/raw/agriculture/cereals/`

### File Naming Convention

`tahillar_{year}.csv`

Years: 2016 through 2025.

### Acquisition Method

Data was manually exported from the MEDAS interface using
province-level geographic selections and annual time periods.

Exports were separated by year to comply with the platform's
50,000-cell query limit.

### Usage Rights

The dataset consists of publicly accessible official statistics.

TÜİK must be acknowledged as the original statistical source.
Applicable reuse and redistribution conditions must be verified
before public distribution of the source files.

### Intended Usage

- Agricultural production analysis
- Regional productivity comparisons
- Historical trend analysis
- Product-level geographic distribution
- Statistical indicators
- Agricultural data quality assessment

### Known Limitations

- Product coverage varies between years.
- Empty values require interpretation using source metadata.
- Empty values must not automatically be treated as zero.
- Exported indicator counts may differ from selected indicators.
- Source data requires structural and numerical validation.

## 4.1 Additional acquired agricultural sources (DS-003–DS-005)

All three groups are TÜİK MEDAS annual province-level CSV exports, covering 2016–2025 and 81 province columns. Acquisition is confirmed by the local inventory on 2026-12-14; individual export timestamps were not independently recorded here. The same references, reuse restrictions and missing-value limitations as DS-002 apply.

| ID | Group | Files | Raw path | Observed indicators |
|---|---|---:|---|---|
| DS-003 | Fruits, beverage and spice crops | 10 | `data/raw/agriculture/fruits/meyveler_{year}.csv` | Orchard area, bearing and non-bearing tree counts, area/tree yield, production |
| DS-004 | Vegetables | 2 | `data/raw/agriculture/vegetables/sebzeler_2016_2020.csv`, `sebzeler_2021_2025.csv` | Sown area, production |
| DS-005 | Agricultural land | 2 | `data/raw/agriculture/land/tarim_alani_2016_2025.csv`, `toplam_tarim_alani_2016_2025.csv` | Five land categories and reported total |

DS-005 contains no crop identifiers. Its category totals reconcile exactly with the separate total export for all 810 province-year groups. DS-006 climate data is deferred to optional V2 research.

The local inventory contains 24 agricultural CSVs and one geographic GeoJSON. Keep raw and processed data excluded from public version control until redistribution rights and attribution requirements have been reviewed. No public distribution approval is implied by acquisition or successful tests.

## 5. Data Governance Policy

The following rules apply to all Agro Metric datasets:

1. Original source files must remain unchanged.
2. Raw and processed datasets must be stored separately.
3. Every dataset must have a registered source identifier.
4. Source attribution and licensing information must be preserved.
5. Data transformations must be reproducible.
6. Missing values must be distinguished from explicit zero values.
7. Validation findings must be documented.
8. Unverified assumptions must not be presented as facts.
9. Redistribution must comply with source-specific usage rights.
10. Data quality issues must be tracked before and after processing.

## 6. Pending Research

- [ ] Verify TÜİK reuse and redistribution conditions.
- [ ] Confirm the meaning of empty statistical values.
- [ ] Investigate historical product classification changes.
- [x] Acquire fruit production datasets.
- [x] Acquire vegetable production datasets.
- [x] Acquire agricultural land datasets.
- [ ] Evaluate climate data availability.
- [ ] Verify map SDK licensing and local usage conditions.

## 6.1 Database source registry

Two source organizations (tuik, osm) and 25 source files are registered. Each source file stores its relative path, filename, category, format, SHA-256 fingerprint, size and applicable period. Re-running source registration with unchanged files inserted zero additional records. Agricultural observations reference the exact registered file version and ETL run. Province geometries currently lack a direct source-file foreign key; processed geometry provenance is maintained through local processing reports. The OSM source metadata declares ODbL-1.0; attribution and derivative distribution obligations still require review. TÜİK redistribution terms remain unverified. Do not publish raw/processed datasets, database exports, or potentially restricted derived outputs until reviewed. Git exclusion is a technical precaution, not a license determination.

## 7. Revision History

| Version | Date | Description |
|---|---|---|
| 0.1 | 2026-12-12 | Initial dataset registry and source documentation |
| 0.2 | 2026-12-14 | Register all acquired V1 sources and geographic processing evidence |
| 0.3 | 2026-12-14 | Document source registry and unresolved redistribution controls |
