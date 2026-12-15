# ADR 0002: Conservative annual change calculation

- Date: 2026-12-15
- Status: Accepted

## Context

Changes in reported production may reflect changes
in data coverage rather than agricultural output.

## Decision

Calculate annual percentage change only when both
consecutive years have complete numeric coverage
and the previous value is nonzero.

Return null when these conditions are not satisfied.

The first requested year also returns null.

## Alternatives

- Compare partial totals directly.
- Compare only provinces observed in both years.
- Estimate missing production.

## Consequences

- Misleading comparisons caused by incomplete
  coverage are reduced.
- Some useful partial comparisons are suppressed.
- Matched-province comparisons may be introduced
  as a separately labeled analytical method.
