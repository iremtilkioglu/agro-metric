# ADR 0009 — Production isolation and database access

- Date: 2026-12-21
- Status: Accepted for V1

## Context

Development, testing and production environments have different
data, access and operational requirements.

The public analytical application does not require database
administration privileges or unrestricted SQL execution.

## Decision

Maintain separate Docker Compose configurations for development,
isolated testing and production.

Use independent development and production database volumes.

Restrict the API to a dedicated database reader account with
explicit read permissions and resource limits.

Place the production database on an internal network.
Connect the backend to database and application networks.
Expose only the Nginx frontend gateway through a loopback port.

Run backend and frontend containers as non-root users with
read-only root filesystems, dropped capabilities and resource limits.

## Alternatives considered

- Shared development and production database: lower setup effort
  but weaker isolation and greater accidental modification risk.
- Administrator credentials in the API: simpler configuration
  but unnecessary privilege exposure.
- Direct public backend exposure: fewer proxy components but
  reduced control over request limits and HTTP policies.

## Consequences

### Benefits

- Reduced application privilege and network exposure.
- Independent environment lifecycle management.
- Explicit request and database resource controls.
- Reproducible local production configuration.

### Trade-offs

- Additional credential and database restoration procedures.
- Resource limits require tuning for actual deployment workloads.
- A separate public HTTPS entry point is still required.
- Database role restrictions are not an absolute security boundary.

## Verification

Local reader permission tests, production restoration,
readiness checks, HTTP security checks and rate-limit tests
were performed during development.

## Future review

Validate TLS, reverse proxy client addressing, backup recovery,
dependency patching and operational monitoring before or after
deployment as appropriate.

Local verification does not constitute a security certification.
