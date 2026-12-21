import { describe, expect, it } from 'vitest'
import { summarizeProductionPeriod } from './production-period'
import type {
  ProductionTrendPoint,
  ProductionTrendResponse,
} from '../../types/api.generated'

function point(
  year: number,
  value: number | null,
  complete = value !== null,
): ProductionTrendPoint {
  return {
    year,
    reported_production_tonnes: value,
    reported_count: value !== null && value > 0 ? 1 : 0,
    zero_count: value === 0 ? 1 : 0,
    missing_count: value === null ? 1 : 0,
    absent_count: 0,
    provinces_with_numeric_data: value !== null ? 1 : 0,
    expected_province_count: 1,
    coverage_percentage: complete ? 100 : 0,
    is_complete_coverage: complete,
    annual_change_pct: null,
  }
}

function trend(
  data: ProductionTrendPoint[],
  start = 2020,
  end = 2023,
): ProductionTrendResponse {
  return {
    crop_code: 'test-crop',
    crop_name: 'Test crop',
    category_code: 'fruits',
    province_code: '35',
    province_name: 'Izmir',
    year_start: start,
    year_end: end,
    data,
  }
}

describe('summarizeProductionPeriod', () => {
  it('calculates complete period statistics', () => {
    const result = summarizeProductionPeriod(trend([
      point(2020, 1000),
      point(2021, 1200),
      point(2022, 900),
      point(2023, 1500),
    ]))

    expect(result.total).toBe(4600)
    expect(result.average).toBe(1150)
    expect(result.absoluteChange).toBe(500)
    expect(result.percentageChange).toBe(50)
    expect(result.peak?.year).toBe(2023)
    expect(result.peak?.reported_production_tonnes).toBe(1500)
    expect(result.isComplete).toBe(true)
    expect(result.expectedYears).toBe(4)
    expect(result.numericYears).toBe(4)
    expect(result.completeYears).toBe(4)

    expect(result.index).toEqual([
      { year: 2020, value: 100 },
      { year: 2021, value: 120 },
      { year: 2022, value: 90 },
      { year: 2023, value: 150 },
    ])
  })

  it('calculates declining production correctly', () => {
    const result = summarizeProductionPeriod(trend([
      point(2020, 1000),
      point(2021, 750),
    ], 2020, 2021))

    expect(result.absoluteChange).toBe(-250)
    expect(result.percentageChange).toBe(-25)
  })

  it('includes explicit zero in complete totals', () => {
    const result = summarizeProductionPeriod(trend([
      point(2020, 100),
      point(2021, 0),
    ], 2020, 2021))

    expect(result.total).toBe(100)
    expect(result.average).toBe(50)
    expect(result.percentageChange).toBe(-100)
    expect(result.index[1].value).toBe(0)
    expect(result.isComplete).toBe(true)
  })

  it('does not divide by a zero baseline', () => {
    const result = summarizeProductionPeriod(trend([
      point(2020, 0),
      point(2021, 500),
    ], 2020, 2021))

    expect(result.absoluteChange).toBe(500)
    expect(result.percentageChange).toBeNull()
    expect(result.index.every((item) => item.value === null))
      .toBe(true)
  })

  it('preserves a complete all-zero period', () => {
    const result = summarizeProductionPeriod(trend([
      point(2020, 0),
      point(2021, 0),
    ], 2020, 2021))

    expect(result.total).toBe(0)
    expect(result.average).toBe(0)
    expect(result.absoluteChange).toBe(0)
    expect(result.percentageChange).toBeNull()
    expect(result.isComplete).toBe(true)
  })

  it('does not treat missing production as zero', () => {
    const result = summarizeProductionPeriod(trend([
      point(2020, 1000),
      point(2021, null),
      point(2022, 900),
      point(2023, 1500),
    ]))

    expect(result.total).toBeNull()
    expect(result.average).toBeNull()
    expect(result.isComplete).toBe(false)
    expect(result.numericYears).toBe(3)
    expect(result.completeYears).toBe(3)
    expect(result.index[1].value).toBeNull()
    expect(result.percentageChange).toBe(50)
  })

  it('distinguishes partial coverage from missing data', () => {
    const result = summarizeProductionPeriod(trend([
      point(2020, 1000),
      point(2021, 2000, false),
      point(2022, 900),
      point(2023, 1500),
    ]))

    expect(result.numericYears).toBe(4)
    expect(result.completeYears).toBe(3)
    expect(result.total).toBeNull()
    expect(result.average).toBeNull()
    expect(result.index[1].value).toBeNull()
    expect(result.peak?.year).toBe(2021)
  })

  it('rejects period change with incomplete baseline', () => {
    const result = summarizeProductionPeriod(trend([
      point(2020, 1000, false),
      point(2021, 1500),
    ], 2020, 2021))

    expect(result.absoluteChange).toBeNull()
    expect(result.percentageChange).toBeNull()
    expect(result.index.every((item) => item.value === null))
      .toBe(true)
  })

  it('rejects period change with incomplete final year', () => {
    const result = summarizeProductionPeriod(trend([
      point(2020, 1000),
      point(2021, 1500, false),
    ], 2020, 2021))

    expect(result.absoluteChange).toBeNull()
    expect(result.percentageChange).toBeNull()
  })

  it('does not calculate change for a single year', () => {
    const result = summarizeProductionPeriod(trend([
      point(2020, 1000),
    ], 2020, 2020))

    expect(result.total).toBe(1000)
    expect(result.average).toBe(1000)
    expect(result.absoluteChange).toBeNull()
    expect(result.percentageChange).toBeNull()
    expect(result.index[0].value).toBe(100)
  })

  it('sorts years without mutating input', () => {
    const data = [
      point(2023, 1500),
      point(2020, 1000),
      point(2022, 900),
      point(2021, 1200),
    ]

    const result = summarizeProductionPeriod(trend(data))

    expect(result.index.map((item) => item.year))
      .toEqual([2020, 2021, 2022, 2023])

    expect(data.map((item) => item.year))
      .toEqual([2023, 2020, 2022, 2021])
  })

  it('chooses the earliest year for equal peaks', () => {
    const result = summarizeProductionPeriod(trend([
      point(2021, 1000),
      point(2020, 1000),
    ], 2020, 2021))

    expect(result.peak?.year).toBe(2020)
  })

  it('rejects duplicate years as complete coverage', () => {
    const result = summarizeProductionPeriod(trend([
      point(2020, 100),
      point(2020, 200),
    ], 2020, 2021))

    expect(result.isComplete).toBe(false)
    expect(result.total).toBeNull()
  })

  it('rejects observations outside the selected period', () => {
    const result = summarizeProductionPeriod(trend([
      point(2019, 100),
      point(2021, 200),
    ], 2020, 2021))

    expect(result.isComplete).toBe(false)
    expect(result.total).toBeNull()
  })

  it('handles an empty dataset', () => {
    const result = summarizeProductionPeriod(trend([]))

    expect(result.total).toBeNull()
    expect(result.average).toBeNull()
    expect(result.peak).toBeNull()
    expect(result.isComplete).toBe(false)
    expect(result.numericYears).toBe(0)
  })
})

describe('production period defensive validation', () => {
  it.each([-100, NaN, Infinity, -Infinity])(
    'excludes invalid production value %s',
    (value) => {
      const result = summarizeProductionPeriod(trend([
        point(2020, 100),
        point(2021, value),
      ], 2020, 2021))

      expect(result.total).toBeNull()
      expect(result.average).toBeNull()
      expect(result.absoluteChange).toBeNull()
      expect(result.percentageChange).toBeNull()
      expect(result.numericYears).toBe(1)
      expect(result.completeYears).toBe(1)
      expect(result.isComplete).toBe(false)
      expect(result.peak?.year).toBe(2020)
      expect(result.index[1].value).toBeNull()
    },
  )

  it('preserves absent intermediate years in the index', () => {
    const result = summarizeProductionPeriod(trend([
      point(2020, 1000),
      point(2023, 1500),
    ]))

    expect(result.index).toEqual([
      { year: 2020, value: 100 },
      { year: 2021, value: null },
      { year: 2022, value: null },
      { year: 2023, value: 150 },
    ])

    expect(result.total).toBeNull()
    expect(result.percentageChange).toBe(50)
    expect(result.isComplete).toBe(false)
  })

  it('handles an inverted period', () => {
    const result = summarizeProductionPeriod(
      trend([], 2023, 2020),
    )

    expect(result.expectedYears).toBe(0)
    expect(result.isComplete).toBe(false)
    expect(result.index).toEqual([])
  })
})
