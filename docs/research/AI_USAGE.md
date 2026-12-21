
# AI-Assisted Development Policy

## 1. Document Information

- Project: Agro Metric
- Target version: 1.0.0
- Document version: 0.5
- Created: 2026-12-12
- Last updated: 2026-12-21
- Status: Active
- Development approach: AI-Assisted Engineering

## 2. Purpose

This document describes how artificial intelligence
is used throughout the research, design, development,
testing, and documentation of Agro Metric.

The objective is to improve development productivity
while maintaining technical ownership, analytical
accuracy, transparency, and reproducibility.

AI-generated outputs are treated as proposals
requiring verification rather than authoritative results.

## 3. AI Tools

| Tool | Purpose |
|---|---|
| ChatGPT | Research assistance |
| ChatGPT | Technical planning |
| ChatGPT | Architecture evaluation |
| ChatGPT | Data analysis assistance |
| ChatGPT | Documentation assistance |
| ChatGPT | Code generation and review |

Additional tools will be documented if introduced
during the development process.

## 4. AI Usage Scope

### 4.1 Research Assistance

AI may assist with:

- Identifying potential data sources
- Understanding technical documentation
- Comparing available technologies
- Investigating data licensing requirements
- Explaining agricultural and statistical concepts
- Identifying potential data quality issues

Official sources remain the primary authority
for source definitions and licensing conditions.

### 4.2 Software Architecture

AI may assist with:

- Evaluating architectural alternatives
- Designing database structures
- Proposing API contracts
- Identifying architectural risks
- Reviewing module responsibilities
- Evaluating maintainability

Architecture decisions must be documented
and approved by the developer.

### 4.3 Data Engineering

AI may assist with:

- CSV parsing strategies
- Data normalization
- Missing value management
- Geographic data integration
- Geometry repair strategies
- Data validation scripts
- ETL pipeline implementation

AI-generated transformations must be tested
against the original source datasets.

### 4.4 Software Development

AI may assist with:

- Generating implementation code
- Creating reusable components
- Refactoring existing code
- Identifying potential bugs
- Writing database queries
- Reviewing API implementations
- Improving code readability

Generated code must be reviewed before acceptance.

### 4.5 Testing and Quality Assurance

AI may assist with:

- Identifying edge cases
- Generating unit tests
- Creating integration tests
- Designing end-to-end test scenarios
- Reviewing calculation accuracy
- Investigating test failures

AI-generated tests do not independently establish
the correctness of an implementation.

Expected results must be verified separately.

### 4.6 Documentation

AI may assist with:

- Technical documentation
- Data dictionaries
- Architecture decision records
- Research logs
- API documentation
- Methodology explanations

Documentation must reflect actual project behavior
and verified research findings.

## 5. Human Oversight and Responsibility

The developer remains responsible for:

- Product requirements
- Technology selection
- Architecture decisions
- Source dataset selection
- Licensing compliance
- Code review
- Analytical methodology
- Validation of results
- Acceptance of generated code
- Final release decisions

AI assistance does not transfer responsibility
for the correctness of the software.

## 6. AI Output Verification Workflow

Every significant AI-generated implementation
should follow this verification process:

1. Define the problem and expected behavior.
2. Generate or evaluate a proposed solution.
3. Review the implementation and assumptions.
4. Check relevant official documentation.
5. Execute the implementation locally.
6. Compare results against expected outcomes.
7. Run automated tests where applicable.
8. Document identified limitations.
9. Accept, revise, or reject the implementation.

Unverified output must not be treated as
a completed or validated feature.

## 7. Verification Matrix

| AI-assisted output | Verification method |
|---|---|
| Data source recommendation | Official source verification |
| Licensing interpretation | Original license documentation |
| CSV parsing code | Raw file inspection and automated tests |
| Database schema | Constraints and relationship validation |
| SQL queries | Expected result comparison |
| Statistical formulas | Independent mathematical calculation |
| Spatial operations | Geometry and coordinate system validation |
| Frontend components | Browser and interaction testing |
| API implementation | Request and response validation |
| Documentation | Comparison against actual implementation |

## 8. Analytical Integrity

AI must not be used to fabricate:

- Agricultural observations
- Missing statistical values
- Production quantities
- Geographic boundaries
- Historical trends
- Validation results
- Test outcomes
- Source references

All analytical outputs must originate from
traceable datasets and documented calculations.

Numerical results must be generated by
deterministic application logic in V1.

## 9. Data Privacy and Security

The project uses publicly accessible agricultural
statistics and geographic datasets.

The following information must not be included
in AI prompts or public source control:

- Database credentials
- API secrets
- Authentication tokens
- Private customer information
- Confidential business records
- Sensitive environment configuration

External AI services must not receive data
without appropriate authorization.

## 10. AI Integration in V1

Agro Metric V1 does not require an integrated
generative AI API.

The analytical engine uses documented, deterministic
calculations implemented through backend SQL and Python
logic and supported frontend TypeScript transformations.

AI is used as a development assistant,
not as the source of agricultural observations
or numerical analytical results.

This decision supports:

- Zero-cost local development
- Reproducible calculations
- Reduced external dependencies
- Transparent analytical behavior
- Independent numerical validation

## 11. AI-Assisted Research Activity Log

### AI-001 — Technology Evaluation

- Date: 2026-12-12
- Activity: Architecture and technology evaluation
- AI contribution: Compared frontend, backend,
  and spatial database alternatives.
- Developer decision: React, TypeScript, Vite,
  FastAPI, PostgreSQL, and PostGIS.
- Status: Preliminary architecture accepted.

### AI-002 — Geographic Data Research

- Date: 2026-12-12
- Activity: Geographic dataset evaluation
- AI contribution: Assisted with understanding
  GeoJSON structure, coordinate systems,
  and geometry validation requirements.
- Developer contribution: Identified and downloaded
  the geographic dataset.
- Verification: Reproducible validation script pending.

### AI-003 — Agricultural Data Acquisition

- Date: 2026-12-12
- Activity: TÜİK MEDAS data acquisition
- AI contribution: Assisted with dataset selection,
  query limit calculations, and export planning.
- Developer contribution: Exported ten annual
  agricultural datasets.
- Status: Source acquisition complete.

### AI-004 — Preliminary Data Profiling

- Date: 2026-12-12
- Activity: Data structure and quality assessment
- AI contribution: Assisted with identifying potential
  data quality findings and normalization requirements.
- Verification: Automated reproduction pending.
- Reference: DATA_QUALITY_REPORT.md

### AI-005 — Analytical Methodology

- Date: 2026-12-12
- Activity: Statistical methodology design
- AI contribution: Proposed analytical formulas,
  calculation requirements, and edge cases.
- Verification: Independent numerical tests pending.
- Reference: METHODOLOGY.md

### AI-006 — Technical Documentation

- Date: 2026-12-12
- Activity: Research documentation
- AI contribution: Assisted with preparing structured
  English technical documentation.
- Developer contribution: Reviewed and maintained
  project documentation locally.
- Status: In progress.

### AI-007 — Local ETL implementation and verification

- Date: 2026-12-14
- AI contribution: Proposed Python environment setup, CSV and metadata parsing, long-format normalization, Decimal classification, data quality reporting, land reconciliation, Shapely geometry repair, and automated tests. Assisted in explaining Python and GIS concepts and revising the six research documents.
- Developer contribution: Created files locally, ran commands, resolved file-placement confusion, executed validation and tests, and supplied terminal output for review.
- Observed evidence: 24 CSV files parsed; 624,753 cells classified; 810/810 land checks; 81/81 processed geometries valid; 34 tests passed and Ruff clean.
- Verification boundary: The assistant did not directly access the developer's local raw datasets or execute the local pipeline. This revision relies on the supplied terminal output. Earlier preliminary estimates should not be represented as independently verified; exact annual code-set changes and some per-year counts remain to be reproduced.
- Limitations: AI-generated tests cover selected cases and existing reports; passing them does not establish full statistical, spatial or application correctness. Human review and source documentation remain necessary. Database/API/UI implementation was pending at this earlier checkpoint; see the subsequent activity below.

## 12. Future AI Integration

Potential V2 capabilities include:

- Natural language data queries
- AI-assisted analytical explanations
- Automated report summarization
- Data anomaly explanations
- Intelligent analytical recommendations

Future AI integration must preserve the distinction
between verified numerical results and generated text.

AI-generated explanations must reference the underlying
analytical results and communicate uncertainty.

## 13. Definition of Done for AI-Assisted Code

AI-assisted code may be considered complete when:

- The developer understands its purpose.
- The implementation satisfies its requirements.
- Relevant assumptions are documented.
- Errors and edge cases are handled.
- Appropriate tests have been executed.
- Results have been independently verified where needed.
- Security and maintainability have been reviewed.
- Documentation reflects actual behavior.

## 14. Known Limitations

Artificial intelligence may produce:

- Incorrect technical explanations
- Nonexistent references
- Outdated library usage
- Invalid statistical assumptions
- Incorrect numerical results
- Insecure implementation patterns
- Unnecessary architectural complexity

These limitations require continuous human oversight
and independent verification.

## 11.1 AI-008 — Database, backend and documentation checkpoint

- Date: 2026-12-14.
- AI contribution: proposed isolated Docker configuration, SQL migrations and constraints, reference loaders, preflight and COPY logic, SQL analytics, benchmark queries, FastAPI pool and metadata schemas, tests, troubleshooting and documentation updates. Suggested fixes for PATH, pytest import paths, unused imports, indentation and test dependency warnings.
- Developer contribution: authored/applied files locally, ran migrations, inspected Swagger responses, executed tests and SQL, reviewed terminal output, initialized Git and provided the documentation archive.
- Evidence: 624,753 loaded observations; 81 valid database geometries; 810 exact land reconciliations; 58 tests passed and Ruff clean; benchmark output supplied by developer. The assistant inspected the uploaded documentation archive but did not access the local source code, raw datasets, database or GitHub repository directly during this revision.
- Verification boundary: local results are not independent replication or proof of production readiness. AI-assisted code requires ongoing review, stronger isolation, source licensing checks and further testing. Frontend design remains a joint future decision. No runtime AI feature or paid AI API is implemented in V1.

## 11.2 AI-009 - Analytics API development

- Date: 2026-12-15.
- AI contribution: Proposed analytical response schemas,
  SQL queries, service functions, API routes, statistical
  rules and automated regression tests.
- Developer contribution: Applied implementation commands
  locally, executed API requests and tests, inspected
  responses and supplied terminal evidence.
- Verification: Overview, land trends, production trends,
  ranking and production map behavior were locally tested.
- Limitation: AI-generated implementation and tests are
  not independent evidence of statistical correctness.

## 11.3 AI-010 - Isolated testing and CI

- Date: 2026-12-15.
- AI contribution: Proposed disposable test database
  configuration, synthetic fixtures, pytest markers,
  environment guards and GitHub Actions workflow.
- Developer contribution: Created and initialized the
  test environment, executed test groups, managed Git
  branches and reviewed GitHub pull request checks.
- Verification: Initial CI pull request passed.
- Limitation: Synthetic fixtures represent selected
  scenarios rather than the complete agricultural dataset.

## 11.4 AI-011 - Spatial architecture and performance

- Date: 2026-12-15.
- AI contribution: Proposed geometry evaluation queries,
  spatial response schemas, separate geometry and
  analytical endpoints, and integration tests.
- Developer contribution: Executed geometry experiments,
  inspected HTTP responses and supplied measured results.
- Evidence: 81 valid geometries, 140,803 original vertices,
  2.666 MiB spatial response and 11.41 KiB analytical
  response.
- Limitation: Single-request local measurements do not
  establish production performance or browser usability.

## 11.5 AI-012 - Documentation and verification checkpoint

- Date: 2026-12-15.
- AI contribution: Drafted technical documentation updates
  and six architecture decision records. Generated
  guarded terminal scripts for local file modifications.
- Developer contribution: Applied documentation changes,
  checked Git differences and provided execution evidence.
- Observed verification: 109 dataset tests and 52 unit
  and isolated integration tests passed locally.
- Ruff reported all checks passed.
- The assistant proposed substantial implementation code
  and technical decisions throughout this milestone.
- The developer directed project scope, executed changes,
  reviewed observable results and controlled repository
  acceptance.
- Independent expert code review has not been completed.
- Remote CI for the spatial analytics branch remains
  pending at this checkpoint.

AI assistance remains a development workflow.
No generative AI service is integrated into the
application runtime.

## 11.6 AI-013 - Frontend architecture and product design

- Period: 2026-12-17 to 2026-12-21.
- AI contribution: Proposed frontend architecture,
  technology comparisons, design tokens, component
  responsibilities, navigation, responsive layouts,
  localization and server-state management.
- Developer contribution: Directed the visual identity,
  evaluated design alternatives, selected product
  requirements and approved technology decisions.
- Implementation: React, TypeScript, Vite, MapLibre GL JS,
  Apache ECharts, TanStack Query and i18next.
- Limitation: Architecture recommendations were developed
  collaboratively and have not received independent
  expert review.

## 11.7 AI-014 - Frontend implementation and analytics

- Period: 2026-12-17 to 2026-12-21.
- AI contribution: Generated substantial frontend code,
  guarded terminal modification scripts, API integration,
  analytical transformations, map interactions, charts,
  filters, comparison views and CSV export utilities.
- Developer contribution: Applied changes locally,
  inspected application behavior, evaluated visual
  results, reported defects and controlled acceptance.
- Verification: Staged TypeScript, ESLint, Vitest,
  API integration and Playwright checks were executed.
- Limitation: AI-generated implementation and tests
  may share incorrect assumptions. Passing tests do
  not establish independent analytical correctness.

## 11.8 AI-015 - Security and production architecture

- Period: December 2026.
- AI contribution: Proposed restricted database roles,
  database resource limits, Docker production isolation,
  Nginx configuration, security headers, rate limits
  and associated verification procedures.
- Developer contribution: Executed configuration changes,
  restored the production database, ran security checks
  and supplied terminal and browser evidence.
- Verification: Local production services, restricted
  access, readiness, security headers and rate-limit
  behavior were tested.
- Limitation: No independent penetration test or
  public infrastructure security assessment was performed.

## 11.9 AI-016 - Performance, accessibility and SEO

- Period: December 2026.
- AI contribution: Assisted with Lighthouse diagnosis,
  layout stability, deferred visualization rendering,
  keyboard interaction, localized routing, static
  metadata, sitemap generation and structured data.
- Developer contribution: Executed browser measurements,
  inspected application behavior, tested proposed fixes
  and provided local verification evidence.
- Observed evidence: Local Lighthouse performance scores
  improved from 73 to 88, and observed layout shift
  decreased from 0.691 to zero.
- Limitation: Measurements were collected across separate
  local runs. Complete accessibility compliance, public
  indexing and generative-engine visibility are unverified.

## 11.10 AI-017 - Delivery documentation and technical debt

- Date: 2026-12-21.
- AI contribution: Drafted architecture decision records,
  frontend architecture documentation, security and
  performance reports, deployment instructions,
  methodology updates and technical debt priorities.
- Developer contribution: Applied documentation changes,
  provided local execution evidence and retained control
  over project scope and release decisions.
- Verification: Documentation changes were checked against
  reported implementation behavior and staged test results.
- Limitation: Final consolidated regression and public
  deployment verification remain pending.

## 11.11 Development contribution disclosure

Agro Metric is an AI-assisted engineering project.

ChatGPT generated substantial portions of implementation
code, automated tests, technical documentation and
terminal-based modification scripts.

The developer defined product objectives, acquired
source datasets, participated in architecture and design
decisions, executed changes locally, inspected results,
reported problems and controlled project acceptance.

The assistant did not independently operate the
developer's local development environment.

Verification records are based primarily on developer-
provided terminal output, browser observations and
documented local measurements.

The project does not claim independently authored code
or completed independent expert verification.

No generative AI service is integrated into the
application runtime.

## 15. Revision History

| Version | Date | Description |
|---|---|---|
| 0.1 | 2026-12-12 | Initial AI-assisted development policy |
| 0.2 | 2026-12-14 | Document AI-assisted ETL development and local verification boundary |
| 0.3 | 2026-12-14 | Record AI-assisted database and API development and evidence boundary |
| 0.4 | 2026-12-15 | Document AI-assisted analytics, spatial architecture, CI and verification |
| 0.5 | 2026-12-21 | Document frontend, security, performance, SEO and development contributions |
