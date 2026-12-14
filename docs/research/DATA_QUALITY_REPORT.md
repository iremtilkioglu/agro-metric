
# Data Quality Report

## 1. Document Information

- Project: Agro Metric
- Target version: 1.0.0
- Document version: 0.3
- Created: 2026-12-12
- Last updated: 2026-12-14
- Status: Automated V1 snapshot; open issues retained
- Phase: Data Engineering

## 2. Executive Summary

Local validation output on 2026-12-14 confirms the following V1 snapshot (2016–2025). These results establish structural and numerical consistency under implemented checks, not independent statistical accuracy.

| Metric | Result |
|---|---:|
| Raw files | 25 (24 CSV + 1 GeoJSON) |
| Dataset groups | 5 |
| Indicator-year rows | 7,713 |
| Potential observation cells | 624,753 |
| Positive values | 253,285 |
| Explicit zeros | 14,066 |
| Valid numeric observations | 267,351 |
| Missing cells | 357,402 |
| Invalid / negative values | 0 / 0 |
| Numeric coverage | 42.79% |
| Province codes matched | 81/81 |
| Raw / processed valid geometries | 80/81; 81/81 |
| Land reconciliation | 810/810 exact matches |
| Automated tests | 58 passed (1.02 s); Ruff clean; no warnings in final run |

| Group | Cells | Positive | Zero | Missing | Valid numeric | Coverage | Unique crop codes |
|---|---:|---:|---:|---:|---:|---:|---:|
| Cereals | 267,948 | 92,831 | 372 | 174,745 | 93,203 | 34.78% | 96 |
| Fruits | 262,035 | 104,698 | 13,180 | 144,157 | 117,878 | 44.99% | 81 |
| Vegetables | 89,910 | 51,371 | 39 | 38,500 | 51,410 | 57.18% | 58 |
| Land | 4,860 | 4,385 | 475 | 0 | 4,860 | 100% | N/A |

Cross-file identity audit confirmed 235 distinct crop codes, no cross-category overlap and no crop name conflicts. Coverage is valid numeric cells divided by potential cells, not accuracy. Source missing-value semantics remain open.

## 3. Assessment Methodology

The initial assessment was performed using Python,
CSV parsing, and Shapely geometry validation.

The following dimensions were evaluated:

- Completeness
- Uniqueness
- Structural consistency
- Temporal consistency
- Geographic coverage
- Numerical validity
- Spatial validity
- Source traceability

Original source files were preserved without modification.

The local validation scripts reproduced aggregate counts on 2026-12-14. Local Git initialization completed; first commit and remote publication remain pending. Evidence: terminal outputs and locally generated JSON reports; the reports themselves were not supplied in the documentation archive.

## 4. DS-001 — Geographic Boundary Assessment

### 4.1 Dataset Profile

| Metric | Result |
|---|---:|
| Total geographic features | 81 |
| Polygon features | 62 |
| MultiPolygon features | 19 |
| Valid geometries | 80 |
| Invalid geometries | 1 |
| Geometry validity rate | 98.77% |

### 4.2 Identified Geometry Issue

Issue ID: DQ-001

- Province: Mersin
- Province code: 33
- Category: Spatial validity
- Severity: High
- Status: Repaired in processed output; raw issue retained

Geometry validation returned the following error:

    Too few points in geometry component
    [33.81444 36.27423]

A geometry component contains an insufficient number
of points to represent a valid polygon.

### 4.3 Proposed Remediation

1. Preserve the original GeoJSON file.
2. Identify the invalid geometry component.
3. Apply a controlled geometry repair operation.
4. Extract valid polygonal components if necessary.
5. Standardize the result to MultiPolygon.
6. Validate the repaired geometry.
7. Compare geometry area before and after repair.
8. Record the transformation and validation results.
9. Save the repaired dataset separately.

On 2026-12-14, `shapely.make_valid` repaired Mersin. The geometry remained MultiPolygon with eight components and unchanged bounds `[32.53756, 36.01672, 35.15165, 37.42835]`. The absolute coordinate-area difference was approximately 1.9984e-15 square degrees. The raw-file SHA-256 comparison passed. All 81 saved geometries passed validity checks; inter-province topology and real-world positional accuracy remain unverified. MultiPolygon conversion for all provinces remains a database-ingestion task.

### 4.4 Acceptance Criteria

- All 81 provinces must remain available.
- All geometries must be valid and non-empty.
- Geometry type must be compatible with the target schema.
- Unexpected spatial changes must be investigated.
- All modifications must be reproducible.

## 5. DS-002 — Agricultural Dataset Assessment

### 5.1 Dataset Profile

- Source: TÜİK MEDAS
- Category: Cereals and Other Field Crops
- Geographic level: Province
- Reference period: 2016–2025
- Number of files: 10
- Format: Pipe-delimited CSV
- Structure: Pivot table

### 5.2 Annual Coverage

| Year | Products | Indicators | Populated cells | Empty cells |
|---|---:|---:|---:|---:|
| 2016 | 79 | 316 | 8,193 | 17,403 |
| 2017 | 79 | 316 | 8,335 | 17,261 |
| 2018 | 78 | 312 | 8,457 | 16,815 |
| 2019 | 77 | 308 | 8,690 | 16,258 |
| 2020 | 79 | 316 | 9,124 | 16,472 |
| 2021 | 85 | 340 | 9,776 | 17,764 |
| 2022 | 85 | 340 | 10,088 | 17,452 |
| 2023 | 85 | 340 | 10,084 | 17,456 |
| 2024 | 85 | 340 | 10,160 | 17,380 |
| 2025 | 95 | 380 | 10,296 | 20,484 |
| Total | 96 unique | 3,308 | 93,203 | 174,745 |

All ten annual files contain 81 province columns.

The total number of data cells is calculated by
multiplying annual indicator counts by province counts.

### 5.3 Data Completeness

| Metric | Count | Percentage |
|---|---:|---:|
| Total cells | 267,948 | 100.00% |
| Populated cells | 93,203 | 34.78% |
| Empty cells | 174,745 | 65.22% |

Explicit numeric zero values: 372.

Zero values are included in the populated cell count.

A low population rate does not necessarily indicate
poor data quality. Agricultural production is geographically
dependent, and not every crop is cultivated in every province.

The statistical meaning of empty source values has not
yet been confirmed.

### 5.4 Structural Validation Results

| Validation rule | Result |
|---|---|
| Expected annual files available | Pass |
| Province column count | Pass |
| Province header consistency | Pass |
| Duplicate indicator-year rows | Pass |
| Numeric parsing | Pass |
| Negative agricultural values | Pass |
| Product coverage consistency | Review required |
| Missing value interpretation | Review required |
| Statistical calculation accuracy | Pending |

No duplicate indicator-year rows, negative values,
or numeric parsing failures were detected in the
initial assessment.

## 5.5 DS-003–DS-005 automated assessment

Fruits: 3,235 indicator-year rows; 405 in 2025 versus 315 in 2024. Numeric coverage fell from 47.82% to 40.12%. Cereals fell from 36.89% to 33.45%. Changing denominators may explain these trends; no production decline is inferred. Exact added/removed code sets remain to be reproduced from the generated report.

Vegetables: 546 rows for 2016–2020 and 564 for 2021–2025, 1,110 total. Coverage was 57.12% and 57.23%, respectively.

Land: 50 category-year rows and 10 total-year rows. All 4,860 cells were numeric. The five categories summed exactly to the published total for each of 810 province-year combinations using Decimal arithmetic; maximum difference 0.0 da.

| Year | Sum of reported provincial land totals (da) |
|---|---:|
| 2016 | 237111591.5 |
| 2017 | 233465984.4 |
| 2018 | 231799859.1 |
| 2019 | 230995034.0 |
| 2020 | 231451336.5 |
| 2021 | 234728774.3 |
| 2022 | 238831266.0 |
| 2023 | 239712314.1 |
| 2024 | 240235824.3 |
| 2025 | 239780259.6 |

## 6. Product Coverage Analysis

### 6.1 Annual Classification Changes

| Year | Added codes | Removed codes | Net change |
|---|---:|---:|---:|
| 2017 | 0 | 0 | 0 |
| 2018 | 0 | 1 | -1 |
| 2019 | 0 | 1 | -1 |
| 2020 | 2 | 0 | +2 |
| 2021 | 6 | 0 | +6 |
| 2022 | 0 | 0 | 0 |
| 2023 | 0 | 0 | 0 |
| 2024 | 0 | 0 | 0 |
| 2025 | 10 | 0 | +10 |

These are historical preliminary findings; exact code-set changes have not yet been rerun in a dedicated automated comparison. Changes are measured against the immediately preceding year.

An added code indicates that a code appears in the current
export but not in the preceding annual export.

It does not necessarily indicate the introduction of
a newly cultivated agricultural product.

### 6.2 Export Selection Discrepancy

During the MEDAS acquisition process:

- Available product selection: 100
- Selected indicators: 395
- Exported products in 2025: 95
- Exported indicators in 2025: 380

Observed differences:

- Product count difference: 5
- Indicator count difference: 15

The reason for these differences has not been established.

Possible explanations include source availability,
classification rules, and export behavior.

These explanations remain unverified hypotheses.

No missing records will be fabricated to compensate
for these differences.

## 7. Data Quality Issue Register

| ID | Dataset | Finding | Severity | Status |
|---|---|---|---|---|
| DQ-001 | DS-001 | Invalid Mersin geometry | High | Repaired in processed output |
| DQ-002 | DS-002 | Product selection and export count difference | Medium | Open |
| DQ-003 | DS-002 | Indicator selection and export count difference | Medium | Open |
| DQ-004 | DS-002 | Historical product coverage differences | Medium | Open |
| DQ-005 | DS-002 | Empty value semantics unconfirmed | High | Open |
| DQ-006 | DS-002 | Pipe-delimited source format | Info | Documented |
| DQ-007 | DS-002 | 96 unique historical product codes | Info | Documented |
| DQ-008 | DS-002 | Product code removed in 2018 | Medium | Open |
| DQ-009 | DS-002 | Product code removed in 2019 | Medium | Open |
| DQ-010 | DS-002 | Six additional codes in 2021 | Medium | Open |
| DQ-011 | DS-002 | Ten additional codes in 2025 | Medium | Open |
| DQ-012 | DS-002 | 174,745 empty data cells | Medium | Open |
| DQ-013 | DS-002 | 372 explicit zero values | Info | Documented |
| DQ-014 | DS-002 | Pivot table normalization required | Medium | Implemented |
| DQ-015 | DS-001 / DS-002 | Different province code formats | Medium | Resolved for code matching |
| DQ-016 | DS-002 | Two additional codes in 2020 | Medium | Open |

Severity definitions:

- High: May prevent reliable processing or interpretation.
- Medium: Requires investigation or controlled transformation.
- Low: Limited impact on the analytical workflow.
- Info: Structural observation or documented characteristic.

Issue severity is a preliminary project assessment.

## 8. Data Transformation Requirements

### 8.1 Geographic Normalization

- Standardize province codes to two-character strings.
- Preserve original geographic identifiers.
- Repair invalid geometries.
- Standardize polygonal geometry types.
- Validate province matching.

### 8.2 Agricultural Normalization

- Parse pipe-delimited CSV files.
- Remove non-data presentation rows.
- Extract product codes and indicator names.
- Parse measurement units.
- Convert pivot tables into normalized observations.
- Validate numerical values.
- Preserve source filenames and reference years.

### 8.3 Missing Value Management

- Preserve empty cells as NULL.
- Preserve explicit numeric zero values.
- Distinguish unavailable observations from reported zero.
- Do not perform undocumented data imputation.
- Investigate missing value semantics using source metadata.

### 8.4 Historical Consistency

- Maintain a dynamic product registry.
- Track product availability by reference year.
- Preserve historical product identifiers.
- Avoid invalid comparisons between unavailable observations.
- Verify product hierarchy before aggregation.

## 9. Future Numerical Validation

The following controls will be implemented during
the data engineering and analytics phases:

- Production and yield consistency checks.
- Sown and harvested area comparisons.
- Measurement unit compatibility.
- Year-over-year change validation.
- Duplicate normalized observation detection.
- Geographic identifier matching.
- Outlier identification.
- Aggregation and product hierarchy validation.

A potential outlier must not automatically be treated
as an incorrect observation.

All findings must be evaluated in their agricultural
and statistical context.

## 10. Data Quality Monitor

Agro Metric V1 is intended to include a data quality
monitor within the Data Hub module.

Planned capabilities:

- Dataset coverage summaries
- Missing and zero value statistics
- Geographic validation results
- Historical product coverage
- Import validation results
- Data source traceability
- Issue severity and resolution status

Displayed quality indicators must be calculated from
actual validation results.

Static demonstration values must not be presented
as production analysis results.

## 11. Evidence and remaining assessments

Generated locally under `data/processed/reports/`:

| Report | Result |
|---|---|
| dataset_inventory.json | 25 expected files present |
| data_quality_report.json | 624,753 cells classified; implemented checks passed |
| land_reconciliation.json | 810 exact matches |
| geo_quality_report.json | Raw geometry check failed as expected; code matching passed |
| geometry_repair_report.json | 81 valid processed geometries; raw unchanged |

Open checks: exact annual product-code changes, product hierarchy, independent indicator semantics and additional domain rules, secondary province name matching, boundary overlap/gap analysis, independent CRS confirmation, source reuse permissions and missing-value semantics. DS-006 is optional V2.

## 12. Current Conclusion

V1 source parsing, normalization, numerical classification, land reconciliation, and geographic repair have been demonstrated locally. The database and metadata API have been implemented and tested locally; analytics API, spatial API and frontend remain pending. Some regression tests inspect existing report artifacts rather than regenerating them; fresh-run orchestration and CI without private datasets are pending. Earlier annual cereal populated-cell counts and classification changes are retained as preliminary detail; only aggregate results and rounded annual coverage have been reproduced in the supplied terminal evidence.

## 12.1 Database and API verification checkpoint

The identity audit found 624,753 unique natural observation keys, zero duplicates and zero indicator-unit conflicts. PostgreSQL contains all 624,753 observations; 267,351 numeric and 357,402 missing. The three value status counts match the source classification exactly. The 25-file inventory and 365 reference records were loaded; 81/81 PostGIS geometries are valid, non-empty MultiPolygon geometries with SRID 4326. SQL land reconciliation returned 810 matches, zero incomplete or mismatched groups and maximum difference 0.0 da. Annual SQL land totals matched the earlier Python totals.

| Annual coverage | 2024 | 2025 |
|---|---:|---:|
| Potential cells | 62,613 | 73,467 |
| Numeric cells | 28,094 | 29,226 |
| Missing cells | 34,519 | 44,241 |
| Coverage | 44.87% | 39.78% |

Coverage fell by 5.09 percentage points while numeric counts increased. The cause is not established; coverage is not an accuracy score. Twelve database tests and twelve API tests passed in addition to 34 pipeline tests. These tests do not prove row-by-row source equality, boundary accuracy, or completeness of all possible indicator combinations. Database reports and local test logs are developer-supplied evidence; no independent rerun was performed during this documentation revision.

## 13. Revision History

| Version | Date | Description |
|---|---|---|
| 0.1 | 2026-12-12 | Initial geographic and agricultural data quality assessment |
| 0.2 | 2026-12-14 | Record automated quality, reconciliation, geometry repair and test results |
| 0.3 | 2026-12-14 | Record database reconciliation, identity audit and API tests |
