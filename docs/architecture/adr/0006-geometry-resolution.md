# ADR 0006: Preserve original geometry resolution

- Date: 2026-12-15
- Status: Accepted for V1

## Context

The stored province geometries contain
140,803 vertices.

Simplification can reduce response size but may
introduce inconsistencies along shared boundaries.

## Decision

Preserve the original stored geometries for V1.

Defer simplification until browser performance
and shared-boundary consistency are evaluated.

## Evidence

ST_SimplifyPreserveTopology experiments:

| Tolerance | Vertices | Size (MiB) |
|---:|---:|---:|
| Original | 140,803 | 2.658 |
| 0.001 | 67,530 | 1.276 |
| 0.005 | 19,005 | 0.362 |
| 0.010 | 10,535 | 0.202 |

All 81 geometries remained individually valid
and non-empty in the tested scenarios.

Tolerance is expressed in coordinate degrees.

## Alternatives

- Serve simplified GeoJSON.
- Provide multiple geometry resolutions.
- Introduce vector tiles.

## Consequences

- No additional simplification error is introduced.
- Initial geometry payload remains relatively large.
- Browser rendering costs require measurement.
- Individual geometry validity does not establish
  geographic accuracy or shared-boundary consistency.
