# Technical Debt and Release Readiness

- Project: Agro Metric
- Date: 2026-12-21
- Scope: V1 delivery and future improvements

## 1. Prioritization policy

| Priority | Definition |
|---|---|
| P0 | Must be resolved before public release |
| P1 | Important near-term reliability or maintenance improvement |
| P2 | Planned improvement based on measured needs |
| P3 | Optional future enhancement |

Technical debt is tracked explicitly rather than hidden
behind successful builds or passing automated tests.

## 2. Release gates

| ID | Priority | Item | Acceptance criteria |
|---|---|---|---|
| TD-001 | P0 | Source reuse and redistribution review | Document applicable TUIK and OSM obligations |
| TD-002 | P0 | Public hosting and persistent storage | Verify deployment resources and database persistence |
| TD-003 | P0 | HTTPS and reverse proxy configuration | Verify TLS, redirects and trusted client addressing |
| TD-004 | P0 | Public SEO configuration | Verify real origin, canonical URLs, sitemap and indexing policy |
| TD-005 | P0 | Final regression | Record successful backend and frontend verification |
| TD-006 | P0 | Frontend CI integration | Successful remote lint, unit test and build workflow |
| TD-007 | P0 | Release security checks | Repeat dependency audits and secret scanning |
| TD-008 | P0 | Recoverable database backup | Verify a retained backup and documented restoration procedure |

Release gates require supporting evidence before closure.

### Gate status — 2026-12-21

| ID | Status | Evidence or remaining requirement |
|---|---|---|
| TD-001 | Open | Source reuse and redistribution review |
| TD-002 | Open | Public hosting and persistence verification |
| TD-003 | Open | HTTPS and trusted proxy verification |
| TD-004 | Open | Public-origin SEO verification |
| TD-005 | Closed for local V1 | 547 automated tests and 19 production HTTP checks passed; subsequent favicon correction verified separately |
| TD-006 | Pending remote verification | Frontend CI job configured |
| TD-007 | Closed for local V1 | Dependency audits, Git history and staged secret scans passed; ignored local secrets reviewed |
| TD-008 | Open | Retained recoverable database backup |

Local gate closure does not establish public deployment readiness.

## 3. Data engineering and analytical debt

| ID | Priority | Item |
|---|---|---|
| TD-009 | P1 | Automated migration history tracking |
| TD-010 | P1 | Independent statistical reconciliation |
| TD-011 | P1 | Automated source version and update management |
| TD-012 | P2 | Full row-level source reconciliation |
| TD-013 | P2 | Independent geographic accuracy and topology review |
| TD-014 | P2 | Additional analytical and quality indicators |

The original dataset snapshot is not distributed with the
repository. Exact reproduction depends on authorized source
access and matching source versions.

Numeric coverage must not be interpreted as statistical accuracy.

## 4. Frontend and visualization debt

| ID | Priority | Item |
|---|---|---|
| TD-015 | P1 | Runtime API response validation |
| TD-016 | P1 | Independent accessibility and contrast review |
| TD-017 | P1 | Safari, Firefox and physical mobile-device testing |
| TD-018 | P2 | Localized crop names |
| TD-019 | P2 | Timeline playback browser-history behavior |
| TD-020 | P2 | External basemap failure handling |
| TD-021 | P2 | Visualization bundle optimization |
| TD-022 | P2 | Geometry simplification with topology preservation |
| TD-023 | P2 | Additional defensive checks for duplicate analytical records |

Generated API types provide compile-time guarantees only.

MapLibre and ECharts bundle sizes remain known trade-offs.

Accessibility automation does not establish complete WCAG compliance.

## 5. Infrastructure and security debt

| ID | Priority | Item |
|---|---|---|
| TD-024 | P1 | Automated off-host backups and retention |
| TD-025 | P1 | Independent security and privilege review |
| TD-026 | P1 | Operational monitoring and alerting |
| TD-027 | P1 | Representative concurrent workload testing |
| TD-028 | P1 | Dependency patching and image pinning policy |
| TD-029 | P1 | Independent clean-host installation |
| TD-030 | P2 | Automated deployment and rollback |
| TD-031 | P2 | Separate development and production database image tags |
| TD-032 | P2 | Enforced repository branch protection |

Local production hardening does not replace public infrastructure
security verification or ongoing maintenance.

## 6. Testing and discoverability debt

| ID | Priority | Item |
|---|---|---|
| TD-033 | P1 | Persist ad hoc production and SEO smoke checks |
| TD-034 | P1 | External structured-data validation |
| TD-035 | P1 | Public search indexing verification |
| TD-036 | P2 | Dataset-independent frontend integration fixtures |
| TD-037 | P2 | Statement and branch coverage measurement |
| TD-038 | P2 | Live database outage and recovery testing |
| TD-039 | P2 | Real-user performance monitoring |
| TD-040 | P2 | Full prerendering or server-side rendering evaluation |
| TD-041 | P3 | Generative-engine visibility measurement |
| TD-042 | P3 | Custom social-sharing preview assets |

Static metadata and noscript content do not guarantee
search rankings or inclusion in AI-generated answers.

## 7. Maintenance policy

- Resolve release gates before public deployment.
- Record evidence when closing an item.
- Reassess priorities when operational requirements change.
- Avoid introducing new infrastructure without a measured need.
- Preserve analytical correctness during optimization.
- Treat security and data integrity regressions as release blockers.

This register is a living engineering document.
