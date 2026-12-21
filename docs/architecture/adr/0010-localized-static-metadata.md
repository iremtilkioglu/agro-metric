# ADR 0010 — Localized static metadata and fallback content

- Date: 2026-12-21
- Status: Accepted for V1

## Context

Agro Metric is a client-rendered application with Turkish and
English routes.

Search engines, link preview services and users without JavaScript
may not receive useful content from an empty application shell.

## Decision

Use explicit localized application routes and a shared page
metadata resolver.

Generate route-specific HTML documents during the Vite build.

Provide localized titles, descriptions, canonical URLs,
language alternatives and social metadata.

Generate a sitemap only when a valid public origin is configured.

Use noindex for local builds and unknown routes.

Generate WebSite, WebApplication and Dataset JSON-LD through
a shared static and runtime implementation.

Provide localized noscript content with source attribution,
dataset scope, limitations and navigation.

Configure Nginx to return HTTP 404 for unknown routes and
permanent redirects for supported legacy routes.

## Alternatives considered

- Runtime metadata only: simpler but depends on JavaScript execution.
- Full server-side rendering: broader initial content access but
  introduces additional runtime and deployment complexity.
- Full page prerendering: improves static content availability but
  requires additional handling of data-dependent application states.

## Consequences

### Benefits

- Localized metadata available without JavaScript.
- Explicit canonical and indexing policies.
- Correct HTTP status behavior for supported routing cases.
- Useful alternative content for non-JavaScript visitors.
- No additional rendering framework.

### Trade-offs

- Interactive analytical content still requires JavaScript.
- Static and runtime metadata rendering must remain consistent.
- Static dataset scope descriptions require maintenance.
- Search indexing and AI-generated answer visibility are not guaranteed.

## Verification

SEO unit tests, generated HTML checks, Chromium metadata lifecycle
checks and JavaScript-disabled route checks passed locally.

## Future review

Validate the real public origin, HTTPS behavior and structured data
after deployment. Reconsider full prerendering or SSR if measured
discoverability requirements justify the additional complexity.
