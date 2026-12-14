
-- Agro Metric
-- Seed: 002
-- Description: Register primary data sources

BEGIN;

INSERT INTO data_sources (
    source_code,
    source_name,
    source_url,
    license,
    attribution,
    description
)
VALUES
    (
        'tuik',
        'Turkish Statistical Institute (TURKSTAT)',
        'https://biruni.tuik.gov.tr/medas/',
        'Redistribution terms pending verification',
        'Turkish Statistical Institute (TURKSTAT)',
        'Agricultural production and land use statistics for 2016-2025. Local research and development use.'
    ),
    (
        'osm',
        'OpenStreetMap',
        'https://www.openstreetmap.org/copyright',
        'ODbL-1.0',
        'OpenStreetMap contributors',
        'Administrative province boundaries derived from OpenStreetMap data.'
    )

ON CONFLICT (source_code) DO NOTHING;

COMMIT;
