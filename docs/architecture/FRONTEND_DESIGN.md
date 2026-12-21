# Frontend Architecture and Design

- Project: Agro Metric
- Version: V1 development checkpoint
- Date: 2026-12-21

## 1. Objectives

The frontend provides interactive agricultural and geospatial
analysis while preserving the statistical semantics of the
underlying API.

Primary objectives include:

- Accurate representation of reported and missing observations.
- Responsive and bilingual analytical workspaces.
- Reusable visualization and filtering components.
- Typed backend integration.
- Predictable loading, empty and error states.
- Maintainable frontend architecture.

## 2. Technology stack

| Technology | Responsibility |
|---|---|
| React 19 | Component-based user interface |
| TypeScript 6 | Static type checking |
| Vite 8 | Development server and production build |
| React Router | Localized routing |
| TanStack Query | Server state and request caching |
| i18next | Translation management |
| MapLibre GL JS | Geographic visualization |
| Apache ECharts | Analytical charts |
| CSS Modules | Component-scoped styling |
| Lucide | Interface icons |
| Vitest | Unit and integration testing |
| Playwright | Browser end-to-end testing |

Exact installed versions are recorded in package-lock.json.

## 3. Application organization

```text
frontend/
  src/
    app/           Routing, providers, localization and SEO
    components/    Shared interface components
    features/      Feature-specific analytical workspaces
    lib/           API integration and shared utilities
    types/         Generated API contracts
  scripts/         API contract and static HTML build utilities
  tests/           Integration and browser tests
```

Feature modules own page-specific presentation and interaction
logic. Shared utilities support consistent analytical behavior
across multiple pages.

## 4. Application routes

| Page | Turkish route | English route |
|---|---|---|
| Overview | /tr | /en |
| Map Explorer | /tr/harita | /en/map |
| Production Analysis | /tr/uretim-analizi | /en/production-analysis |
| Agricultural Land | /tr/tarim-alanlari | /en/agricultural-land |
| Data and Methodology | /tr/veri-ve-metodoloji | /en/data-and-methodology |

Localized routes are defined centrally.

Legacy routes redirect to their Turkish equivalents.
Unknown routes render a not-found interface and return HTTP 404
under the production Nginx configuration.

## 5. Data flow

```mermaid
flowchart TD
    A[User interaction] --> B[Validated URL filters]
    B --> C[TanStack Query]
    C --> D[Typed API client]
    D --> E[FastAPI]
    E --> F[(PostgreSQL and PostGIS)]
    F --> E
    E --> D
    D --> C
    C --> G[Analytical transformations]
    G --> H[Charts]
    G --> I[Maps]
    G --> J[Tables and CSV]
```

The API remains responsible for authoritative database queries
and core aggregation policies.

Frontend transformations support presentation, comparisons,
classification, period summaries and exports.

## 6. API integration

TypeScript contracts are generated from the FastAPI OpenAPI schema.

The shared API client uses relative API URLs, encoded query
parameters, request cancellation and structured error handling.

TanStack Query manages caching, request lifecycle and retries.

Geometry and analytical values are requested separately.

Province geometry is cached independently of crop and year
selections to avoid unnecessary repeated geometry transfers.

Generated types provide compile-time checking but do not validate
arbitrary response payloads at runtime.

## 7. Analytical filter state

Supported analytical selections are represented in URL query
parameters.

Independent scopes prevent one overview workspace from
unintentionally modifying another.

Filter values are validated against available metadata.

Comparison selections exclude invalid or duplicate primary values.
Year ranges are normalized to supported periods.

Language switching preserves supported analytical query parameters.

Temporary presentation settings remain local to their components.

## 8. Analytical semantics

The frontend preserves four distinct observation states:

| State | Interpretation |
|---|---|
| REPORTED | Positive reported production value |
| ZERO | Explicit numeric zero |
| MISSING | Existing observation without a numeric value |
| ABSENT | No corresponding observation record |

Missing and absent observations are not converted to zero.

Incomplete coverage is disclosed alongside supported totals.

Annual percentage change requires comparable observations
and a nonzero previous value.

Period summaries distinguish complete and incomplete series.
Index comparisons require valid reference values.

Agricultural land units are converted between decares and hectares
using one hectare equal to ten decares.

See the methodology documentation for calculation policies.

## 9. Visualization architecture

### Geographic visualization

MapLibre GL JS renders province boundaries and analytical layers.

The map explorer supports:

- Province selection and inspection.
- Two-dimensional and extruded three-dimensional modes.
- Basemap selection.
- Layer opacity and boundary controls.
- Historical playback.
- Comparable classification scales.
- Supported CSV exports.

Three-dimensional extrusion represents analytical magnitude,
not terrain elevation or physical crop height.

Province geometry is joined to analytical values through
province identifiers.

External basemap styles are optional to the core local
province-layer rendering. External tile and font failures
may still affect basemap presentation.

### Charts

Apache ECharts provides production trends, rankings,
comparison charts and agricultural land visualization.

Chart configuration is shared where appropriate.

Numeric gaps remain gaps rather than interpolated observations.

Chart containers respond to layout changes and respect
reduced-motion preferences.

### Heatmaps and tables

Production heatmaps use a shared period classification scale.

Tables preserve numeric zero, missingness and incomplete
coverage indicators.

Supported analytical exports use CSV encoding, escaped fields
and safeguards against common spreadsheet formula injection.

## 10. Design system

The visual identity uses agricultural green, neutral earth
tones and restrained analytical accent colors.

| Token | Value |
|---|---|
| Primary brand | #174C38 |
| Secondary green | #34775B |
| Soft green | #E2EDE0 |
| Application background | #F5F6F2 |
| Primary text | #202D29 |
| Secondary text | #53645C |
| Border | #DEE4DE |
| Focus indicator | #2457B7 |
| Error | #A33132 |

Typography:

- IBM Plex Sans: interface and analytical text.
- Source Serif 4: editorial typography.
- IBM Plex Mono: selected technical and numeric information.

Fonts are bundled locally through Fontsource.

Shared design tokens, component styles and responsive layouts
support consistent application presentation.

## 11. Responsive design and accessibility

The application uses responsive analytical layouts and
mobile-oriented navigation.

Accessibility measures include:

- Semantic headings and landmarks.
- Keyboard navigation and visible focus indicators.
- Skip navigation.
- Accessible form names and labels.
- Loading and error announcements.
- Reduced-motion handling.
- Keyboard-accessible deferred content.
- Localized JavaScript-disabled fallback content.

Browser-based accessibility checks were performed locally.

Automated checks do not establish complete WCAG conformance.
Independent assistive-technology and contrast review remain open.

## 12. Performance strategy

Route-level lazy loading separates page-specific code.

Expensive overview visualizations are activated when needed
rather than mounted immediately.

A stable route loading layout reduces avoidable layout shifts.

Geometry caching avoids repeated downloads during analysis.

Production responses use HTTP compression and immutable
caching for hashed assets.

MapLibre and ECharts remain relatively large dependencies.
Their bundle sizes are documented rather than hidden by
increasing build warning thresholds.

## 13. SEO and content accessibility

A shared metadata resolver defines page language, canonical
URLs, language alternatives and indexing policy.

The build generates localized HTML documents with static metadata.

React updates metadata during client-side navigation.

A valid configured public origin enables canonical URLs,
sitemap generation and supported JSON-LD structured data.

Local builds remain noindex by default.

JavaScript-disabled visitors receive localized scope descriptions,
source attribution, limitations and navigation.

The production server returns HTTP 404 for unknown routes.

This is not full server-side rendering or complete prerendering.
Public search visibility and generative-engine visibility
have not yet been measured.

## 14. Testing strategy

Frontend verification includes:

- TypeScript compilation and ESLint.
- Unit tests for analytical and presentation utilities.
- API integration tests against the populated local environment.
- Playwright navigation, interaction and resilience tests.
- Responsive viewport checks.
- CSV export checks.
- Metadata, structured data and static HTML checks.

Final consolidated test results are maintained in TESTING_REPORT.md.

## 15. Known limitations

- Interactive analysis requires JavaScript.
- Runtime API schema validation is not implemented.
- Product names originate from the Turkish source dataset.
- External basemap availability is not guaranteed.
- Browser history behavior during timeline playback needs review.
- Full assistive-technology and cross-browser verification is pending.
- Large visualization dependencies remain a performance trade-off.
- Public SEO and GEO outcomes have not been measured.

## 16. Related architecture decisions

- [ADR 0007](adr/0007-frontend-architecture.md)
- [ADR 0008](adr/0008-url-based-analysis-filters.md)
- [ADR 0009](adr/0009-production-isolation.md)
- [ADR 0010](adr/0010-localized-static-metadata.md)
