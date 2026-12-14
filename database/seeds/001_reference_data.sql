
-- Agro Metric
-- Seed: 001
-- Description: Initialize static reference data

BEGIN;

-- Crop categories

INSERT INTO crop_categories (
    category_code,
    category_name
)
VALUES
    ('cereals', 'Cereals and Other Field Crops'),
    ('fruits', 'Fruits, Beverage and Spice Crops'),
    ('vegetables', 'Vegetables')
ON CONFLICT (category_code) DO NOTHING;


-- Measurement units

INSERT INTO units (
    unit_code,
    unit_name,
    description
)
VALUES
    ('da', 'Decare', 'One decare equals 1000 square meters'),
    ('t', 'Metric Tonne', 'One tonne equals 1000 kilograms'),
    ('kg/da', 'Kilograms per Decare', 'Area-based crop yield'),
    ('kg/tree', 'Kilograms per Tree', 'Tree-based crop yield'),
    ('count', 'Count', 'Number of individual units')
ON CONFLICT (unit_code) DO NOTHING;


-- Agricultural indicators

INSERT INTO indicators (
    indicator_code,
    indicator_name,
    unit_id,
    requires_crop
)
SELECT
    v.indicator_code,
    v.indicator_name,
    u.unit_id,
    v.requires_crop
FROM (
    VALUES
        ('production', 'Production', 't', TRUE),
        ('sown_area', 'Sown Area', 'da', TRUE),
        ('harvested_area', 'Harvested Area', 'da', TRUE),
        ('area_yield', 'Area Yield', 'kg/da', TRUE),
        ('tree_yield', 'Tree Yield', 'kg/tree', TRUE),
        ('bearing_tree_count', 'Bearing Tree Count', 'count', TRUE),
        ('non_bearing_tree_count', 'Non-bearing Tree Count', 'count', TRUE),
        ('orchard_area', 'Orchard Area', 'da', TRUE),

        ('fallow_area', 'Fallow Area', 'da', FALSE),
        ('field_crop_area', 'Field Crop Area', 'da', FALSE),
        ('fruit_crop_area', 'Fruit Crop Area', 'da', FALSE),
        ('ornamental_area', 'Ornamental Area', 'da', FALSE),
        ('vegetable_area', 'Vegetable Area', 'da', FALSE),
        ('total_agricultural_area', 'Total Agricultural Area', 'da', FALSE)

) AS v (
    indicator_code,
    indicator_name,
    unit_code,
    requires_crop
)
JOIN units AS u
    ON u.unit_code = v.unit_code

ON CONFLICT (indicator_code) DO NOTHING;

COMMIT;
