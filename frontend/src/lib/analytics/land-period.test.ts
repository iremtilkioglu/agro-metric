import { describe, expect, it } from 'vitest'
import {
  getLandValue,
  getCompleteLandValue,
  summarizeLandPeriod,
} from './land-period'
import type {
  LandTrendPoint,
  LandTrendResponse,
} from '../../types/api.generated'

function point(
  year: number,
  hectares: number | null,
  complete = hectares !== null,
): LandTrendPoint {
  return {
    year,
    total_area_hectares: hectares,
    total_area_da: hectares === null ? null : hectares * 10,
    provinces_with_numeric_data: hectares === null ? 0 : 1,
    expected_province_count: 1,
    coverage_percentage: complete ? 100 : 0,
    is_complete_coverage: complete,
    annual_change_pct: null,
  }
}

function trend(
  data: LandTrendPoint[],
  start = 2020,
  end = 2023,
): LandTrendResponse {
  return {
    province_code: '35',
    province_name: 'Izmir',
    year_start: start,
    year_end: end,
    data,
  }
}

describe('getLandValue', () => {
  it('selects the requested unit', () => {
    const data = point(2020, 125.5)

    expect(getLandValue(data, 'ha')).toBe(125.5)
    expect(getLandValue(data, 'da')).toBe(1255)
  })

  it('preserves explicit zero', () => {
    expect(getLandValue(point(2020, 0), 'ha')).toBe(0)
  })

  it.each([null, -10, NaN, Infinity, -Infinity])(
    'rejects invalid area %s',
    (value) => {
      expect(getLandValue(point(2020, value), 'ha')).toBeNull()
    },
  )

  it('handles an absent point', () => {
    expect(getLandValue(undefined, 'ha')).toBeNull()
  })

  it('distinguishes reported area from complete coverage', () => {
    const data = point(2020, 500, false)

    expect(getLandValue(data, 'ha')).toBe(500)
    expect(getCompleteLandValue(data, 'ha')).toBeNull()
  })
})

describe('summarizeLandPeriod', () => {
  const completeTrend = trend([
    point(2020, 1000),
    point(2021, 1100),
    point(2022, 1200),
    point(2023, 1250),
  ])

  it('calculates endpoint area change', () => {
    const result = summarizeLandPeriod(completeTrend, 'ha')

    expect(result.startArea).toBe(1000)
    expect(result.endArea).toBe(1250)
    expect(result.absoluteChange).toBe(250)
    expect(result.percentageChange).toBe(25)
    expect(result.completeYears).toBe(4)
    expect(result.expectedYears).toBe(4)
    expect(result.isComplete).toBe(true)
  })

  it('preserves percentage change across units', () => {
    const ha = summarizeLandPeriod(completeTrend, 'ha')
    const da = summarizeLandPeriod(completeTrend, 'da')

    expect(da.startArea).toBe(10000)
    expect(da.endArea).toBe(12500)
    expect(da.absoluteChange).toBe(2500)
    expect(da.percentageChange).toBe(ha.percentageChange)
    expect(da.index).toEqual(ha.index)
  })

  it('calculates the base-year index', () => {
    const result = summarizeLandPeriod(completeTrend, 'ha')

    expect(result.index.map((item) => item.year))
      .toEqual([2020, 2021, 2022, 2023])

    const expected = [100, 110, 120, 125]

    result.index.forEach((item, index) => {
      expect(item.value).toBeCloseTo(expected[index], 8)
    })
  })

  it('calculates declining agricultural area', () => {
    const result = summarizeLandPeriod(trend([
      point(2020, 1000),
      point(2021, 800),
    ], 2020, 2021), 'ha')

    expect(result.absoluteChange).toBe(-200)
    expect(result.percentageChange).toBe(-20)
  })

  it('does not divide by a zero baseline', () => {
    const result = summarizeLandPeriod(trend([
      point(2020, 0),
      point(2021, 100),
    ], 2020, 2021), 'ha')

    expect(result.absoluteChange).toBe(100)
    expect(result.percentageChange).toBeNull()
    expect(result.index.every((item) => item.value === null))
      .toBe(true)
  })

  it('handles a zero final area', () => {
    const result = summarizeLandPeriod(trend([
      point(2020, 100),
      point(2021, 0),
    ], 2020, 2021), 'ha')

    expect(result.absoluteChange).toBe(-100)
    expect(result.percentageChange).toBe(-100)
    expect(result.index[1].value).toBe(0)
  })

  it('does not calculate change for a single year', () => {
    const result = summarizeLandPeriod(trend([
      point(2020, 1000),
    ], 2020, 2020), 'ha')

    expect(result.startArea).toBe(1000)
    expect(result.endArea).toBe(1000)
    expect(result.absoluteChange).toBeNull()
    expect(result.percentageChange).toBeNull()
  })

  it('preserves missing intermediate years', () => {
    const result = summarizeLandPeriod(trend([
      point(2020, 1000),
      point(2023, 1250),
    ]), 'ha')

    expect(result.isComplete).toBe(false)
    expect(result.completeYears).toBe(2)
    expect(result.expectedYears).toBe(4)

    expect(result.index).toEqual([
      { year: 2020, value: 100 },
      { year: 2021, value: null },
      { year: 2022, value: null },
      { year: 2023, value: 125 },
    ])

    expect(result.percentageChange).toBe(25)
  })

  it('rejects change with incomplete starting coverage', () => {
    const result = summarizeLandPeriod(trend([
      point(2020, 1000, false),
      point(2021, 1200),
    ], 2020, 2021), 'ha')

    expect(result.startArea).toBeNull()
    expect(result.absoluteChange).toBeNull()
    expect(result.percentageChange).toBeNull()
  })

  it('rejects change with incomplete ending coverage', () => {
    const result = summarizeLandPeriod(trend([
      point(2020, 1000),
      point(2021, 1200, false),
    ], 2020, 2021), 'ha')

    expect(result.endArea).toBeNull()
    expect(result.absoluteChange).toBeNull()
    expect(result.percentageChange).toBeNull()
  })

  it('sorts observations without mutating input', () => {
    const data = [
      point(2021, 1200),
      point(2020, 1000),
    ]

    const result = summarizeLandPeriod(
      trend(data, 2020, 2021),
      'ha',
    )

    expect(result.index.map((item) => item.year))
      .toEqual([2020, 2021])

    expect(data.map((item) => item.year))
      .toEqual([2021, 2020])
  })

  it('handles an empty dataset', () => {
    const result = summarizeLandPeriod(trend([]), 'ha')

    expect(result.isComplete).toBe(false)
    expect(result.completeYears).toBe(0)
    expect(result.startArea).toBeNull()
    expect(result.endArea).toBeNull()
    expect(result.index).toHaveLength(4)
    expect(result.index.every((item) => item.value === null))
      .toBe(true)
  })

  it('handles an inverted period', () => {
    const result = summarizeLandPeriod(
      trend([], 2023, 2020),
      'ha',
    )

    expect(result.expectedYears).toBe(0)
    expect(result.isComplete).toBe(false)
    expect(result.index).toEqual([])
  })
})
