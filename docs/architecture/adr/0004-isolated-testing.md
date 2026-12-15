# ADR 0004: Isolated integration testing

- Date: 2026-12-15
- Status: Accepted

## Context

The complete agricultural dataset is not distributed
with the repository.

Automated verification must not depend on private
source files or modify the development database.

## Decision

Use a separate disposable PostgreSQL/PostGIS
database on port 5434.

Apply the same migrations and reference seeds
used by the development environment.

Load synthetic observations and geometries.

Separate unit, integration and dataset tests.

Run unit and isolated integration tests through
GitHub Actions.

## Alternatives

- Execute all tests against the development database.
- Mock every database interaction.
- Distribute the complete source dataset through CI.

## Consequences

- CI can execute without the original datasets.
- PostgreSQL and PostGIS behavior can be tested.
- Synthetic fixtures require ongoing maintenance.
- Full dataset regression remains a local task.
- The fixture does not reproduce all production
  data distributions or geometry complexity.
