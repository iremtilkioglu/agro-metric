import { describe, expect, it } from 'vitest'
import { indexProvinceProduction } from './province-production'
import { toProvinceGeoJSON } from './province-geometry'
import type { ApiResponse } from '../api/client'
import { productionFixture } from './spatial.fixtures'

describe('indexProvinceProduction', () => {
  it('indexes observations by their exact province codes', () => {
    const first = productionFixture('01', 100)
    const second = productionFixture('09', 200)

    const index = indexProvinceProduction([second, first])

    expect(index.size).toBe(2)
    expect(index.get('01')).toEqual(first)
    expect(index.get('09')).toEqual(second)
    expect(index.has('1')).toBe(false)
    expect(index.has('9')).toBe(false)
  })

  it('returns undefined for an unknown province', () => {
    const index = indexProvinceProduction([
      productionFixture('35', 100),
    ])

    expect(index.get('06')).toBeUndefined()
  })

  it('preserves explicit zero and missing values', () => {
    const index = indexProvinceProduction([
      productionFixture('01', 0, 'ZERO'),
      productionFixture('02', null, 'MISSING'),
    ])

    expect(index.get('01')?.production_tonnes).toBe(0)
    expect(index.get('02')?.production_tonnes).toBeNull()
  })

  it('handles an empty dataset', () => {
    expect(indexProvinceProduction([]).size).toBe(0)
  })
})

describe('toProvinceGeoJSON', () => {
  it('preserves province identity and geometry coordinates', () => {
    const source: ApiResponse<'/api/v1/spatial/provinces'> = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {
            province_code: '01',
            province_name: 'Adana',
          },
          geometry: {
            type: 'MultiPolygon',
            coordinates: [
              [
                [
                  [35, 37],
                  [36, 37],
                  [36, 38],
                  [35, 38],
                  [35, 37],
                ],
              ],
            ],
          },
        },
      ],
    }

    const result = toProvinceGeoJSON(source)

    expect(result.type).toBe('FeatureCollection')
    expect(result.features).toHaveLength(1)
    expect(result.features[0].id).toBe('01')

    expect(result.features[0].properties)
      .toEqual(source.features[0].properties)

    expect(result.features[0].geometry)
      .toEqual(source.features[0].geometry)
  })
})
