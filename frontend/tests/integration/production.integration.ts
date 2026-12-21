import { beforeAll, describe, expect, it } from 'vitest'
import './api.setup'

import { apiGet } from '../../src/lib/api/client'
import type { ApiResponse } from '../../src/lib/api/client'
import { toProvinceGeoJSON } from '../../src/lib/spatial/province-geometry'
import { createExplorerGeoJSON } from '../../src/lib/spatial/explorer-metrics'
import { createProductionColorScale } from '../../src/lib/spatial/production-color-scale'
import { createProductionMatrix } from '../../src/lib/analytics/production-matrix'
import { summarizeProductionPeriod } from '../../src/lib/analytics/production-period'

const crops = [
  { name: 'Pear', code: '01.24.21.00.00.' },
  { name: 'Wheat', code: '01.11.12.00.00.' },
  { name: 'Tomato', code: '01.13.34.00.01.' },
]

type ProductionMap =
  ApiResponse<'/api/v1/analytics/production-map'>

type ProductionTrend =
  ApiResponse<'/api/v1/analytics/production-trend'>

let provinces:
  ApiResponse<'/api/v1/metadata/provinces'>

let geometry: ReturnType<typeof toProvinceGeoJSON>

beforeAll(async () => {
  const [metadata, spatial] = await Promise.all([
    apiGet('/api/v1/metadata/provinces', {}),
    apiGet('/api/v1/spatial/provinces', {}),
  ])

  provinces = metadata
  geometry = toProvinceGeoJSON(spatial)
})

describe('live spatial integration', () => {
  it('preserves all 81 unique province identities', () => {
    expect(geometry.features).toHaveLength(81)

    const codes = geometry.features.map(
      (feature) => feature.properties.province_code,
    )

    expect(new Set(codes).size).toBe(81)

    expect([...codes].sort()).toEqual(
      provinces.map((province) => province.province_code).sort(),
    )
  })

  it('preserves province names and geometry types', () => {
    const names = new Map(
      provinces.map((province) => [
        province.province_code,
        province.province_name,
      ]),
    )

    for (const feature of geometry.features) {
      expect(feature.properties.province_name).toBe(
        names.get(feature.properties.province_code),
      )

      expect(feature.geometry.type).toBe('MultiPolygon')
      expect(feature.geometry.coordinates.length).toBeGreaterThan(0)
    }
  })
})

describe.each(crops)('$name live production integration', ({ code }) => {
  let maps: ProductionMap[]
  let trend: ProductionTrend
  let nationalTrend: ProductionTrend

  const years = [2020, 2021, 2022, 2023, 2024, 2025]

  beforeAll(async () => {
    const results = await Promise.all([
      Promise.all(years.map((year) =>
        apiGet('/api/v1/analytics/production-map', {
          crop_code: code,
          year,
        }),
      )),
      apiGet('/api/v1/analytics/production-trend', {
        crop_code: code,
        province_code: '35',
        year_start: 2020,
        year_end: 2025,
      }),
      apiGet('/api/v1/analytics/production-trend', {
        crop_code: code,
        year_start: 2020,
        year_end: 2025,
      }),
    ])

    maps = results[0]
    trend = results[1]
    nationalTrend = results[2]
  })

  it('receives exactly 81 unique provinces per year', () => {
    expect(maps).toHaveLength(years.length)

    for (const annual of maps) {
      expect(annual.data).toHaveLength(81)

      expect(new Set(
        annual.data.map((item) => item.province_code),
      ).size).toBe(81)

      expect(
        annual.data.map((item) => item.province_code).sort(),
      ).toEqual(
        provinces.map((item) => item.province_code).sort(),
      )
    }
  })

  it('joins actual API values to the correct geometry', () => {
    const annual = maps[maps.length - 1]
    const result = createExplorerGeoJSON(geometry, annual.data)

    expect(result.features).toHaveLength(81)

    const observations = new Map(
      annual.data.map((item) => [item.province_code, item]),
    )

    for (const feature of result.features) {
      const properties = feature.properties
      const observation = observations.get(properties.province_code)

      expect(observation).toBeDefined()

      expect(properties.production_tonnes)
        .toBe(observation?.production_tonnes)

      expect(properties.value_status)
        .toBe(observation?.value_status)
    }
  })

  it('assigns every positive observation to one legend class', () => {
    const observations = maps.flatMap((annual) => annual.data)
    const scale = createProductionColorScale(observations)

    expect(scale.length).toBeGreaterThan(0)
    expect(scale.length).toBeLessThanOrEqual(5)

    for (const observation of observations) {
      if (
        observation.value_status !== 'REPORTED' ||
        observation.production_tonnes === null
      ) continue

      const value = observation.production_tonnes

      expect(value).toBeGreaterThan(0)

      const matches = scale.filter(
        (item) => value >= item.min && value <= item.max,
      )

      expect(matches).toHaveLength(1)
    }
  })

  it('builds a complete 81-province matrix structure', () => {
    const matrix = createProductionMatrix(provinces, years, maps)

    expect(matrix).toHaveLength(81)

    for (const row of matrix) {
      expect(row.cells).toHaveLength(years.length)
      expect(row.expectedYears).toBe(years.length)

      for (const cell of row.cells) {
        const annual = maps.find((item) => item.year === cell.year)

        const observation = annual?.data.find(
          (item) => item.province_code === row.provinceCode,
        )

        expect(cell.production).toEqual(observation)
      }
    }
  })

  it('matches provincial matrix values with the trend endpoint', () => {
    const matrix = createProductionMatrix(provinces, years, maps)
    const izmir = matrix.find((row) => row.provinceCode === '35')

    expect(izmir).toBeDefined()
    expect(trend.data).toHaveLength(years.length)

    for (const point of trend.data) {
      const cell = izmir?.cells.find(
        (item) => item.year === point.year,
      )

      expect(cell).toBeDefined()

      expect(cell?.production?.production_tonnes ?? null)
        .toBe(point.reported_production_tonnes)
    }
  })

  it('matches annual map totals with national trend values', () => {
    expect(nationalTrend.data).toHaveLength(years.length)

    for (const annual of maps) {
      const point = nationalTrend.data.find(
        (item) => item.year === annual.year,
      )

      expect(point).toBeDefined()

      expect(annual.reported_production_tonnes)
        .toBe(point?.reported_production_tonnes)

      expect(annual.is_complete_coverage)
        .toBe(point?.is_complete_coverage)
    }
  })

  it('reconciles matrix totals with complete provincial periods', () => {
    const matrix = createProductionMatrix(provinces, years, maps)
    const izmir = matrix.find((row) => row.provinceCode === '35')
    const summary = summarizeProductionPeriod(trend)

    expect(izmir).toBeDefined()
    expect(summary.isComplete).toBe(izmir?.isComplete)

    if (summary.isComplete) {
      expect(summary.total).toBeCloseTo(
        izmir?.reportedTotal ?? NaN,
        6,
      )
    } else {
      expect(summary.total).toBeNull()
    }
  })
})
