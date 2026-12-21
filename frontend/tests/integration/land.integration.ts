import { beforeAll, describe, expect, it } from 'vitest'
import './api.setup'

import { apiGet } from '../../src/lib/api/client'
import type { LandTrendResponse } from '../../src/types/api.generated'
import { summarizeLandPeriod } from '../../src/lib/analytics/land-period'

const geographies = [
  { name: 'Türkiye', code: undefined },
  { name: 'İzmir', code: '35' },
]

describe.each(geographies)('$name live land integration', ({ code }) => {
  let trend: LandTrendResponse

  beforeAll(async () => {
    trend = await apiGet('/api/v1/analytics/land-trend', {
      province_code: code,
      year_start: 2016,
      year_end: 2025,
    })
  })

  it('receives all ten requested years', () => {
    expect(trend.data.map((point) => point.year).sort(
      (a, b) => a - b,
    )).toEqual(
      Array.from({ length: 10 }, (_, index) => 2016 + index),
    )
  })

  it('preserves hectare and decare conversion', () => {
    for (const point of trend.data) {
      if (point.total_area_hectares === null) {
        expect(point.total_area_da).toBeNull()
      } else {
        expect(point.total_area_da).toBeCloseTo(
          point.total_area_hectares * 10,
          1,
        )
      }
    }
  })

  it('produces consistent period summaries in both units', () => {
    const hectares = summarizeLandPeriod(trend, 'ha')
    const decares = summarizeLandPeriod(trend, 'da')

    expect(hectares.isComplete).toBe(true)
    expect(decares.isComplete).toBe(true)

    expect(hectares.completeYears).toBe(10)
    expect(decares.completeYears).toBe(10)

    expect(decares.startArea).toBeCloseTo(
      (hectares.startArea ?? NaN) * 10,
      1,
    )

    expect(decares.endArea).toBeCloseTo(
      (hectares.endArea ?? NaN) * 10,
      1,
    )

    expect(decares.absoluteChange).toBeCloseTo(
      (hectares.absoluteChange ?? NaN) * 10,
      1,
    )

    expect(decares.percentageChange).toBeCloseTo(
      hectares.percentageChange ?? NaN,
      5,
    )
  })

  it('produces a unit-independent base-100 index', () => {
    const hectares = summarizeLandPeriod(trend, 'ha')
    const decares = summarizeLandPeriod(trend, 'da')

    expect(hectares.index).toHaveLength(10)
    expect(decares.index).toHaveLength(10)

    expect(hectares.index[0].value).toBe(100)
    expect(decares.index[0].value).toBe(100)

    for (let index = 0; index < 10; index++) {
      expect(decares.index[index].year)
        .toBe(hectares.index[index].year)

      expect(decares.index[index].value).toBeCloseTo(
        hectares.index[index].value ?? NaN,
        5,
      )
    }
  })
})
