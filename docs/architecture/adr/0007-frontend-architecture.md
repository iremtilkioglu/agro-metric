# ADR 0007 — Frontend architecture

- Date: 2026-12-21
- Status: Accepted for V1

## Context

Agro Metric requires an interactive, bilingual interface for
agricultural statistics, geospatial exploration and historical
comparisons.

The application must remain maintainable, responsive and usable
without paid visualization services or AI runtime dependencies.

## Decision

Use React, TypeScript and Vite as the frontend foundation.

Use React Router for localized routes, TanStack Query for server
state, i18next for translations and CSS Modules for component styling.

Use MapLibre GL JS for geographic visualization and Apache ECharts
for analytical charts.

Generate TypeScript API contracts from the backend OpenAPI schema.

Separate feature-specific components from shared UI, API and
analytical utilities.

## Alternatives considered

- Angular: structured but introduces a larger framework surface.
- Next.js: provides server-rendering capabilities but adds runtime
  and deployment complexity for the current interactive application.
- D3.js: offers detailed visualization control but requires more
  implementation effort for standard analytical charts.
- Commercial mapping SDKs: may introduce service costs or
  provider-specific dependencies.

## Consequences

### Benefits

- Typed API integration and modular feature organization.
- Reusable analytical and visualization components.
- Independent frontend and backend development.
- Static frontend deployment through Nginx.
- No mandatory paid mapping SDK.

### Trade-offs

- Client-side rendering requires JavaScript for interactive analysis.
- MapLibre and ECharts introduce substantial bundle sizes.
- External basemap availability remains a dependency.
- Generated TypeScript types do not provide runtime response validation.

## Mitigations

Use route-level lazy loading, deferred visualization rendering,
geometry caching, local map fallback and build-time metadata.

## Future review

Reconsider server rendering, runtime schema validation and
additional visualization optimization when justified by measured needs.
