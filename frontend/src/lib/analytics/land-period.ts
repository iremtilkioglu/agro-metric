import type {
  LandTrendPoint,
  LandTrendResponse,
} from '../../types/api.generated'

export type LandUnit = 'ha' | 'da'

export function getLandValue(
  point: LandTrendPoint | undefined,
  unit: LandUnit,
): number | null {
  if (!point) return null

  const value = unit === 'ha'
    ? point.total_area_hectares
    : point.total_area_da

  return value !== null &&
    Number.isFinite(value) &&
    value >= 0
    ? value
    : null
}

export function getCompleteLandValue(
  point: LandTrendPoint | undefined,
  unit: LandUnit,
): number | null {
  return point?.is_complete_coverage
    ? getLandValue(point, unit)
    : null
}

export function summarizeLandPeriod(
  trend: LandTrendResponse,
  unit: LandUnit,
) {
  const points = [...trend.data].sort(
    (a, b) => a.year - b.year,
  )

  const byYear = new Map(
    points.map((point) => [point.year, point]),
  )

  const expectedYears = Math.max(
    0,
    trend.year_end - trend.year_start + 1,
  )

  const years = Array.from(
    { length: expectedYears },
    (_, index) => trend.year_start + index,
  )

  const startPoint = byYear.get(trend.year_start)
  const endPoint = byYear.get(trend.year_end)

  const startArea = getCompleteLandValue(
    startPoint,
    unit,
  )

  const endArea = getCompleteLandValue(
    endPoint,
    unit,
  )

  const absoluteChange =
    expectedYears > 1 &&
    startArea !== null &&
    endArea !== null
      ? endArea - startArea
      : null

  const percentageChange =
    absoluteChange !== null &&
    startArea !== null &&
    startArea > 0
      ? (absoluteChange / startArea) * 100
      : null

  const completeYears = years.filter(
    (year) =>
      getCompleteLandValue(
        byYear.get(year),
        unit,
      ) !== null,
  ).length

  const index = years.map((year) => {
    const value = getCompleteLandValue(
      byYear.get(year),
      unit,
    )

    return {
      year,
      value:
        startArea !== null &&
        startArea > 0 &&
        value !== null
          ? (value / startArea) * 100
          : null,
    }
  })

  return {
    startArea,
    endArea,
    absoluteChange,
    percentageChange,
    expectedYears,
    completeYears,
    isComplete:
      expectedYears > 0 &&
      completeYears === expectedYears,
    index,
  }
}
