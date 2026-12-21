import type { CropResponse } from '../../types/api.generated'

export interface ProductionAnalysisPeriod {
  yearStart: number | null
  yearEnd: number | null
  comparisonCrop: string | null
}

export function resolveProductionAnalysisPeriod(
  params: URLSearchParams,
  years: readonly number[],
  crops: readonly CropResponse[],
  primaryCrop: string | null,
): ProductionAnalysisPeriod {
  const validYears = [...new Set(years)]
    .filter(Number.isSafeInteger)
    .sort((a, b) => a - b)

  const firstYear = validYears[0] ?? null
  const lastYear = validYears.at(-1) ?? null

  function resolveYear(
    key: string,
    fallback: number | null,
  ): number | null {
    const value = params.get(key)

    if (value === null || !/^\d{4}$/.test(value)) {
      return fallback
    }

    const year = Number(value)

    return validYears.includes(year)
      ? year
      : fallback
  }

  let yearStart = resolveYear(
    'productionAnalysisYearStart',
    firstYear,
  )

  let yearEnd = resolveYear(
    'productionAnalysisYearEnd',
    lastYear,
  )

  if (
    yearStart !== null &&
    yearEnd !== null &&
    yearStart > yearEnd
  ) {
    [yearStart, yearEnd] = [yearEnd, yearStart]
  }

  const requestedComparison = params.get(
    'productionAnalysisComparisonCrop',
  )

  const comparisonCrop = crops.find(
    (crop) =>
      crop.crop_code === requestedComparison &&
      crop.crop_code !== primaryCrop,
  )?.crop_code ?? null

  return {
    yearStart,
    yearEnd,
    comparisonCrop,
  }
}

export function writeProductionAnalysisPeriod(
  params: URLSearchParams,
  period: ProductionAnalysisPeriod,
): URLSearchParams {
  const next = new URLSearchParams(params)

  const values = {
    productionAnalysisYearStart: period.yearStart,
    productionAnalysisYearEnd: period.yearEnd,
    productionAnalysisComparisonCrop: period.comparisonCrop,
  }

  for (const [key, value] of Object.entries(values)) {
    if (value === null) {
      next.delete(key)
    } else {
      next.set(key, String(value))
    }
  }

  return next
}
