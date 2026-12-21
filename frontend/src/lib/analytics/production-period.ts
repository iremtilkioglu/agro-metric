import type { ApiResponse } from '../api/client'
import { getNonNegativeFiniteValue } from './numeric-value'

type ProductionTrend =
  ApiResponse<'/api/v1/analytics/production-trend'>

type TrendPoint = ProductionTrend['data'][number]

function completeValue(
  point: TrendPoint | undefined,
): number | null {
  if (!point?.is_complete_coverage) {
    return null
  }

  return getNonNegativeFiniteValue(point.reported_production_tonnes)
}

export function summarizeProductionPeriod(
  trend: ProductionTrend,
) {
  const points = [...trend.data].sort(
    (a, b) => a.year - b.year,
  )

  const first = points.find(
    (point) => point.year === trend.year_start,
  )

  const last = points.find(
    (point) => point.year === trend.year_end,
  )

  const start = completeValue(first)
  const end = completeValue(last)

  const expectedYears = Math.max(
    0,
    trend.year_end - trend.year_start + 1,
  )

  const numericPoints = points.filter(
    (point) => getNonNegativeFiniteValue(
      point.reported_production_tonnes,
    ) !== null,
  )

  const completePoints = points.filter(
    (point) => completeValue(point) !== null,
  )

  const isComplete =
    expectedYears > 0 &&
    points.length === expectedYears &&
    new Set(points.map((point) => point.year)).size === expectedYears &&
    points.every(
      (point) =>
        point.year >= trend.year_start &&
        point.year <= trend.year_end,
    ) &&
    completePoints.length === expectedYears

  const total = isComplete
    ? completePoints.reduce(
        (sum, point) =>
          sum + (point.reported_production_tonnes ?? 0),
        0,
      )
    : null

  const average = total !== null
    ? total / expectedYears
    : null

  const hasChangePeriod =
    trend.year_end > trend.year_start

  const absoluteChange =
    hasChangePeriod &&
    start !== null &&
    end !== null
      ? end - start
      : null

  const percentageChange =
    absoluteChange !== null &&
    start !== null &&
    start > 0
      ? (absoluteChange / start) * 100
      : null

  const peak = numericPoints.reduce<TrendPoint | null>(
    (current, point) => {
      if (
        current === null ||
        (point.reported_production_tonnes ?? 0) >
          (current.reported_production_tonnes ?? 0)
      ) {
        return point
      }

      return current
    },
    null,
  )

  const index = Array.from(
    { length: expectedYears },
    (_, offset) => trend.year_start + offset,
  ).map((year) => {
    const point = points.find((item) => item.year === year)
    const value = completeValue(point)

    return {
      year,
      value:
        start !== null &&
        start > 0 &&
        value !== null
          ? (value / start) * 100
          : null,
    }
  })

  return {
    total,
    average,
    absoluteChange,
    percentageChange,
    peak,
    index,
    isComplete,
    expectedYears,
    numericYears: numericPoints.length,
    completeYears: completePoints.length,
  }
}
