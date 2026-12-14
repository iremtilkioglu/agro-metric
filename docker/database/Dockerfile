
FROM postgres:17-trixie

LABEL org.opencontainers.image.title="Agro Metric Database"
LABEL org.opencontainers.image.description="PostgreSQL 17 with PostGIS"

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        postgresql-17-postgis-3 \
        postgresql-17-postgis-3-scripts \
    && rm -rf /var/lib/apt/lists/*
