# ADR 0005: Separate spatial and analytical responses

- Date: 2026-12-15
- Status: Accepted

## Context

Province boundaries remain unchanged during
crop and year filter interactions.

Repeatedly transferring geometry with production
values would increase response payload sizes.

## Decision

Expose geometry through /api/v1/spatial/provinces.

Expose analytical values through
/api/v1/analytics/production-map.

Join the responses using province_code.

The intended frontend loads geometry once during
map initialization and updates analytical values
when filters change.

## Evidence

Local HTTP measurements:

- Geometry response: 2.666 MiB, 158.72 ms.
- Analytical response: 11.41 KiB, 35.02 ms.

The analytical payload is approximately
99.58 percent smaller.

## Alternatives

- Return enriched GeoJSON for every filter request.
- Introduce a vector tile service.

## Consequences

- Repeated geometry transfers can be avoided.
- The frontend must maintain consistent join keys.
- Separate response loading states are required.
- Browser performance and actual transfer savings
  remain unverified.
