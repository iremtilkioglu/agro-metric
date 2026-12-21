import { describe, expect, it } from 'vitest'
import {
  createExplorerScale,
  createExplorerGeoJSON,
} from './explorer-metrics'
import {
  geometryFixture,
  productionFixture,
} from './spatial.fixtures'

describe('createExplorerScale', () => {
  it('finds the maximum reported production', () => {
    const scale = createExplorerScale([
      productionFixture('01', 100),
      productionFixture('02', 500),
      productionFixture('03', 250),
    ])

    expect(scale.maxProduction).toBe(500)
  })

  it('excludes non-reported values from the maximum', () => {
    const scale = createExplorerScale([
      productionFixture('01', 100),
      productionFixture('02', 0, 'ZERO'),
      productionFixture('03', null, 'MISSING'),
      productionFixture('04', null, 'ABSENT'),
      productionFixture('05', 9999, 'MISSING'),
    ])

    expect(scale.maxProduction).toBe(100)
  })

  it('excludes invalid reported values', () => {
    const scale = createExplorerScale([
      productionFixture('01', -100),
      productionFixture('02', Number.NaN),
      productionFixture('03', Infinity),
      productionFixture('04', null),
    ])

    expect(scale.maxProduction).toBe(0)
    expect(scale.colors).toEqual([])
  })

  it('handles an empty dataset', () => {
    expect(createExplorerScale([])).toEqual({
      colors: [],
      maxProduction: 0,
    })
  })
})

describe('createExplorerGeoJSON', () => {
  it('calculates proportional extrusion heights', () => {
    const result = createExplorerGeoJSON(
      geometryFixture(['01', '02', '03']),
      [
        productionFixture('01', 100),
        productionFixture('02', 250),
        productionFixture('03', 500),
      ],
    )

    expect(
      result.features.map((feature) => feature.properties.height),
    ).toEqual([36000, 90000, 180000])
  })

  it('joins production by province code rather than array order', () => {
    const result = createExplorerGeoJSON(
      geometryFixture(['01', '02']),
      [
        productionFixture('02', 500),
        productionFixture('01', 100),
      ],
    )

    expect(
      result.features.map(
        (feature) => feature.properties.production_tonnes,
      ),
    ).toEqual([100, 500])
  })

  it('preserves leading zeros in province identifiers', () => {
    const result = createExplorerGeoJSON(
      geometryFixture(['01', '09', '35']),
      [],
    )

    expect(result.features.map((feature) => feature.id))
      .toEqual(['01', '09', '35'])

    expect(
      result.features.map(
        (feature) => feature.properties.province_code,
      ),
    ).toEqual(['01', '09', '35'])
  })

  it('distinguishes zero, missing and absent observations', () => {
    const result = createExplorerGeoJSON(
      geometryFixture(['01', '02', '03', '04']),
      [
        productionFixture('01', 0, 'ZERO'),
        productionFixture('02', null, 'MISSING'),
        productionFixture('03', null, 'ABSENT'),
      ],
    )

    expect(
      result.features.map(
        (feature) => feature.properties.value_status,
      ),
    ).toEqual(['ZERO', 'MISSING', 'ABSENT', 'ABSENT'])

    expect(
      result.features.map(
        (feature) => feature.properties.production_tonnes,
      ),
    ).toEqual([0, null, null, null])

    expect(
      result.features.map((feature) => feature.properties.height),
    ).toEqual([0, 0, 0, 0])

    expect(
      result.features.map((feature) => feature.properties.color),
    ).toEqual([
      '#E2EDE0',
      '#EEE5D5',
      '#D8DCDE',
      '#D8DCDE',
    ])
  })

  it('does not create heights for invalid reported values', () => {
    const result = createExplorerGeoJSON(
      geometryFixture(['01', '02', '03', '04', '05']),
      [
        productionFixture('01', -10),
        productionFixture('02', Number.NaN),
        productionFixture('03', Infinity),
        productionFixture('04', null),
        productionFixture('05', 100),
      ],
    )

    expect(
      result.features.map((feature) => feature.properties.height),
    ).toEqual([0, 0, 0, 0, 180000])
  })

  it('uses a shared reference scale across years', () => {
    const geometry = geometryFixture(['01', '02'])

    const firstYear = [
      productionFixture('01', 100),
      productionFixture('02', 200),
    ]

    const secondYear = [
      productionFixture('01', 100),
      productionFixture('02', 400),
    ]

    const reference = createExplorerScale([
      ...firstYear,
      ...secondYear,
    ])

    const first = createExplorerGeoJSON(
      geometry,
      firstYear,
      reference,
    )

    const second = createExplorerGeoJSON(
      geometry,
      secondYear,
      reference,
    )

    expect(first.features[0].properties.height).toBe(45000)
    expect(second.features[0].properties.height).toBe(45000)

    expect(first.features[0].properties.color)
      .toBe(second.features[0].properties.color)

    expect(first.features[1].properties.height).toBe(90000)
    expect(second.features[1].properties.height).toBe(180000)
  })

  it('preserves geometry coordinates', () => {
    const geometry = geometryFixture(['01', '02'])
    const original = structuredClone(geometry)

    const result = createExplorerGeoJSON(
      geometry,
      [productionFixture('01', 100)],
    )

    expect(result.features.map((feature) => feature.geometry))
      .toEqual(original.features.map((feature) => feature.geometry))

    expect(geometry).toEqual(original)
  })

  it('preserves all 81 features with partial production data', () => {
    const codes = Array.from(
      { length: 81 },
      (_, index) => String(index + 1).padStart(2, '0'),
    )

    const result = createExplorerGeoJSON(
      geometryFixture(codes),
      [productionFixture('35', 500)],
    )

    expect(result.features).toHaveLength(81)

    expect(
      result.features.filter(
        (feature) => feature.properties.value_status === 'ABSENT',
      ),
    ).toHaveLength(80)

    expect(
      result.features.find((feature) => feature.id === '35')
        ?.properties.production_tonnes,
    ).toBe(500)
  })

  it('handles an empty feature collection', () => {
    const result = createExplorerGeoJSON(
      geometryFixture([]),
      [productionFixture('01', 100)],
    )

    expect(result.features).toEqual([])
  })
})
