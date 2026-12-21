# Security Report

- Project: Agro Metric
- Scope: V1 local production environment
- Date: 2026-12-21
- Status: Internal verification; independent audit pending

## 1. Security objectives

Agro Metric is a public-facing analytical application without
user accounts, payment processing or public data modification.

The security architecture aims to reduce unnecessary privileges,
protect database credentials, constrain resource consumption
and minimize application exposure.

## 2. Threat model

| Threat | Primary mitigation |
|---|---|
| SQL injection | Parameterized database queries |
| Excessive database privileges | Restricted API reader role |
| Credential exposure | Environment isolation and ignored secret files |
| Database network exposure | Internal production database network |
| Resource exhaustion | Rate limits, timeouts and resource constraints |
| Cross-site scripting | React escaping and Content Security Policy |
| Clickjacking | Frame restrictions |
| Spreadsheet formula injection | CSV field sanitization |
| Dependency vulnerabilities | Dependency auditing |
| Accidental environment modification | Separate database volumes |

These controls reduce risk but do not eliminate every attack
vector or operational failure.

## 3. Database security

Migrations 007 and 008 introduce restricted API access and
database resource controls.

The API reader receives explicit access to required analytical
tables and views rather than database administration privileges.

Production API credentials are separate from administrator
credentials.

Configured reader resource policies include:

| Policy | Value |
|---|---:|
| Role connection limit | 20 |
| Statement timeout | 5 seconds |
| Lock timeout | 2 seconds |
| Transaction timeout | 15 seconds |
| Idle transaction timeout | 15 seconds |
| Temporary file limit | 64 MB |
| Work memory | 4 MB |

The application connection pool also limits waiting requests.

Default read-only transactions provide an additional safeguard,
but do not constitute an absolute database security boundary.

## 4. Production network isolation

The production environment uses separate database and
application networks.

The database network is internal.

The backend connects to both networks, while the frontend
gateway connects only to the application network.

Neither the backend nor the database publishes a host port.

The frontend gateway binds to the host loopback interface.

Development, isolated testing and production use separate
database volumes or disposable storage.

## 5. Container hardening

Backend and frontend containers use:

- Non-root runtime users.
- Read-only root filesystems.
- Temporary writable storage.
- Dropped Linux capabilities.
- No-new-privileges restrictions.
- CPU, memory and process limits.

The database retains the writable storage required for
PostgreSQL operation.

## 6. HTTP security

The Nginx gateway provides:

- Content Security Policy.
- X-Content-Type-Options.
- X-Frame-Options.
- Referrer-Policy.
- Permissions-Policy.
- Request body size limits.
- Connection and request timeouts.
- API rate limiting.
- Connection limits.

The Content Security Policy permits required external
OpenFreeMap resources and MapLibre workers.

Inline styles remain permitted for visualization compatibility.

HTTPS and HSTS require the final public deployment configuration.

## 7. Resource protection

| Control | Configured value |
|---|---:|
| API request rate | 10 requests/second per address |
| API burst allowance | 40 |
| Gateway connection limit | 30 per address |
| Backend memory limit | 512 MB |
| Frontend memory limit | 128 MB |
| Database memory limit | 1536 MB |
| Uvicorn concurrency limit | 64 |

These values are initial deployment settings, not validated
public capacity guarantees.

## 8. Credential management

Secret environment files are excluded from Git.

Example environment files contain placeholders rather than
production credentials.

Production administrator and API reader passwords must be
independent.

The production backend receives reader credentials only.

Database administration utilities configure reader passwords
without embedding production secrets in source code.

The Docker build context excludes secret environment files.

## 9. Verification evidence

The following checks were performed during staged development:

- Database reader permission tests.
- SQL parameterization review.
- CSV formula injection regression tests.
- Dependency vulnerability audits.
- Repository secret scanning.
- Production database restoration.
- API readiness and network isolation checks.
- Nginx configuration validation.
- HTTP security header checks.
- Browser Content Security Policy checks.
- API rate-limit verification.

A local 100-request rate-limit exercise returned 41 successful
responses and 59 HTTP 429 responses.

This demonstrates enforcement in the tested scenario, not
resistance to distributed denial-of-service attacks.

Dependency and secret scan results describe their execution
time only and must be repeated before release.

## 10. Remaining risks

| Risk | Required action |
|---|---|
| Public TLS configuration | Verify during deployment |
| Reverse proxy client addressing | Validate trusted proxy configuration |
| Database backup durability | Establish off-host backups and recovery tests |
| Dependency changes | Repeat audits and establish patching policy |
| Mutable container image tags | Review digest pinning |
| Database role edge cases | Perform independent privilege review |
| External basemap dependencies | Monitor availability and provider policies |
| Resource exhaustion | Measure realistic concurrent workloads |
| Operational incidents | Establish monitoring and response procedures |

## 11. Conclusion

The local V1 production environment implements layered security
controls and reduced application privileges.

Public deployment security remains dependent on hosting,
TLS, proxy configuration, operational practices and maintenance.

This report is not a penetration test, security certification
or guarantee of vulnerability-free operation.

## 12. Final local security verification

Date: 2026-12-21.

- npm dependency audit: zero known vulnerabilities reported.
- Python dependency audit: zero known vulnerabilities reported.
- Gitleaks Git history scan: four commits, no leaks reported.
- Working-directory scan: three findings.
- One finding was located in .env.
- Two findings were located in .env.production.
- Both environment files were confirmed untracked and ignored.
- No other working-directory findings were reported.
- Production HTTP security headers passed verification.
- Nginx configuration and API readiness passed.

Expected local secret files were retained. No detection rules
were disabled to suppress these findings.

The staged release content passed prohibited-path checks
and Gitleaks secret scanning on 2026-12-21.
No staged secret findings were reported.

Public infrastructure security, TLS and trusted proxy
configuration remain unverified.

These results are point-in-time observations, not a security
certification or independent penetration test.
