# ADR 0003: Provincial ranking and production shares

- Date: 2026-12-15
- Status: Accepted

## Context

Provincial production rankings must handle ties,
explicit zeros and incomplete national coverage.

## Decision

Use SQL RANK for competition ranking.

Equal production values receive equal ranks.
Province code determines ordering within ties.

Include numeric zero observations and exclude
missing or absent observations from ranking.

Calculate production shares using all reported
numeric production values before applying limits.

Return null shares when the total is zero.

## Alternatives

- ROW_NUMBER for unique sequential ranks.
- DENSE_RANK for consecutive distinct ranks.
- Calculate shares using only returned rows.

## Consequences

- Equal production values receive equal treatment.
- Ranking positions may contain gaps.
- A row limit may split a group of tied provinces.
- Shares describe reported production, not an
  independently established complete national total.
