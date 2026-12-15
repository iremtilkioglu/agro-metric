# ADR 0001: Preserve observation semantics

- Date: 2026-12-15
- Status: Accepted

## Context

Agricultural source data contains positive values,
explicit zeros and missing numeric values.
Some expected observations may not exist at all.

Treating all unavailable values as zero would
distort agricultural statistics.

## Decision

Preserve REPORTED, ZERO and MISSING statuses
in the database.

Derive ABSENT at query time when an expected
observation record does not exist.

Calculate numeric coverage separately from
observation record availability.

## Alternatives

- Replace missing values with zero.
- Remove incomplete observations.
- Impute missing values.

## Consequences

- Source observation semantics remain distinguishable.
- Aggregation and visualization require explicit
  missingness handling.
- Partial totals must be labeled appropriately.
- No statistical imputation is performed in V1.
