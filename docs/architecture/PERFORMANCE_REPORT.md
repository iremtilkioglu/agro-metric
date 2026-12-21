# Application Performance Report

- Project: Agro Metric
- Date: 2026-12-21
- Environment: Local Apple Silicon development machine
- Status: Staged measurements; final regression pending

## 1. Measurement scope

Performance measurements were collected during development
using the local database, API, Docker production environment,
Chromium and Lighthouse.

The measurements are not public production benchmarks,
real-user monitoring results or service-level guarantees.

## 2. Dataset and backend baseline

| Metric | Observed result |
|---|---:|
| Agricultural observations | 624,753 |
| Initial ETL execution | 11.83 seconds |
| Rejected observations | 0 |
| Valid province geometries | 81/81 |
| Land reconciliation | 810/810 |
| Original geometry vertices | 140,803 |
| Production map response | 11.41 KiB |

Detailed database measurements are maintained in
[DATABASE_PERFORMANCE.md](DATABASE_PERFORMANCE.md).

## 3. Spatial response optimization

Province geometry is requested separately from analytical
production values.

This avoids downloading complete geographic boundaries
whenever crop or year selections change.

The frontend caches province geometry independently.

Production HTTP compression produced the following local
geometry response measurements:

| Metric | Size |
|---|---:|
| Uncompressed response | 2729.51 KiB |
| Compressed response | 866.65 KiB |
| Transfer-size reduction | 68.25% |

Geometry simplification experiments were performed, but
simplified boundaries were not adopted for V1 because shared
boundary topology requires further evaluation.

## 4. Frontend loading strategy

Implemented optimizations include:

- Route-level code splitting.
- Lazy loading of visualization components.
- Deferred mounting of expensive overview sections.
- Independent geometry caching.
- Request cancellation and server-state caching.
- Stable route loading layouts.
- Locally bundled fonts.
- HTTP compression.
- Immutable caching for hashed assets.

Deferred overview sections reduce unnecessary initial
visualization work and postpone related API requests.

## 5. Lighthouse observations

Mobile-mode Lighthouse observations from staged local checks:

| Metric | Initial | Intermediate | Latest staged |
|---|---:|---:|---:|
| Performance | 73 | 85 | 88 |
| Accessibility | 97 | 97 | 100 |
| Best practices | 100 | 100 | 100 |
| Cumulative Layout Shift | 0.691 | 0 | 0 |

The initial layout shift was associated with the route
loading layout and footer movement.

A stable loading container reduced the observed layout
shift to zero in subsequent local checks.

Unused JavaScript reported by Lighthouse decreased from
approximately 303.7 KiB to 46 KiB across staged checks.

This represents an approximate 84.9% reduction in the
reported unused JavaScript estimate.

These observations were collected across separate runs.
They are not controlled repeated benchmark averages.

The accessibility score does not establish complete
WCAG compliance.

## 6. Production build size

Observed Vite build output after the localized HTML fallback
implementation:

| Bundle | Minified | Gzip estimate |
|---|---:|---:|
| Main application | 411.83 kB | 130.10 kB |
| Apache ECharts | 534.11 kB | 180.29 kB |
| MapLibre GL JS | 1094.23 kB | 300.64 kB |
| MapLibre worker | 524.03 kB | Not reported |

These are build artifact sizes, not the total resources
transferred during every page visit.

Visualization libraries remain substantial dependencies.
Their loading is separated from the initial application path
where supported by the current architecture.

Vite chunk-size warnings remain visible.

## 7. Optimization decisions

V1 prioritizes:

- Correct analytical semantics.
- Responsive interaction.
- Avoiding unnecessary initial work.
- Stable page layouts.
- Maintainable visualization architecture.

Further aggressive bundle optimization and geometry
simplification are deferred until measured requirements
justify their complexity.

## 8. Final verification requirements

Before release:

- Repeat the complete frontend and backend test suites.
- Rebuild the production application.
- Repeat mobile Lighthouse measurements.
- Verify geometry compression and cache behavior.
- Confirm that deferred visualizations remain functional.
- Verify production readiness and public deployment behavior.

Repeated Lighthouse measurements should use comparable
browser settings and report the median where practical.

## 9. Remaining limitations

- No real-user performance monitoring.
- No public hosting latency measurements.
- No representative concurrent workload benchmark.
- Large visualization dependencies remain.
- External basemap latency is provider-dependent.
- Public-origin Lighthouse and detailed metric verification remain pending.

Local measurements demonstrate development improvements
but do not establish public production capacity.

## 10. Final local Lighthouse observation

Date: 2026-12-21.
Environment: local Docker production, Chrome Lighthouse,
mobile navigation mode, /tr.

| Category | Before favicon correction | After correction |
|---|---:|---:|
| Performance | 89 | 89 |
| Accessibility | 100 | 100 |
| Best practices | 96 | 100 |
| SEO | 63 | 63 |

The missing favicon generated an HTTP 404 browser error.
A 602-byte SVG favicon and legacy favicon redirect resolved
the observed issue.

The final performance score is 16 points above the initial
staged score of 73.

The local noindex policy intentionally prevents indexing.
The SEO score is therefore not a public-origin SEO result.

Remaining observations include an estimated 150 ms
render-blocking CSS opportunity and a 433 ms critical
request-chain latency before the favicon correction.

These optimizations are deferred for V1.

The final result is a single post-correction observation,
not a median of three equivalent runs. Detailed final
FCP, LCP, TBT, CLS and Speed Index values were not recorded.

No field performance or complete accessibility compliance
claim is made.
