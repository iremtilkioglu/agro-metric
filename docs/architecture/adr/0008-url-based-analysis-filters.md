# ADR 0008 — URL-based analytical filter state

- Date: 2026-12-21
- Status: Accepted for V1

## Context

The application contains multiple analytical workspaces with
independent crop, year, province and comparison selections.

Users should be able to reload, share and revisit supported
analytical selections without losing their filter state.

## Decision

Represent supported analytical filters through URL query parameters.

Use independent parameter scopes for overview analysis, map,
trend, ranking, map explorer and dedicated production analysis.

Validate requested values against available metadata and normalize
invalid or incompatible selections.

Preserve supported query parameters during language switching.

Keep temporary presentation state, including camera position and
layer appearance, outside the analytical URL contract.

## Alternatives considered

- Component-only state: simple but loses selections on reload.
- Global state store: centralizes state but does not automatically
  provide shareable analytical URLs.
- Local storage: persists selections but does not make them shareable.

## Consequences

### Benefits

- Shareable analytical selections.
- Reproducible supported filter configurations.
- Independent analytical workspaces.
- Browser navigation support.

### Trade-offs

- URL parsing and validation require explicit rules.
- Metadata must be available before some selections can be resolved.
- Query parameters can increase URL length.
- Timeline playback may create additional browser history entries.

## Mitigations

Use scoped parameters, validated defaults, deterministic year
normalization and automated filter regression tests.

Canonical metadata excludes analytical query parameters.

## Future review

Review browser history behavior during playback and introduce
versioned URL contracts if filter semantics change substantially.
