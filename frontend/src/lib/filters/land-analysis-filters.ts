import type { ProvinceResponse } from '../../types/api.generated'
import type { LandUnit } from '../analytics/land-period'

export interface LandAnalysisFilters {
  province: string | null
  comparisonProvince: string | null
  yearStart: number | null
  yearEnd: number | null
  unit: LandUnit
}

export function resolveLandAnalysisFilters(
  params: URLSearchParams,
  availableYears: readonly number[],
  provinces: readonly ProvinceResponse[],
): LandAnalysisFilters {
  const years = [...new Set(availableYears)]
    .filter(Number.isSafeInteger)
    .sort((a, b) => a - b)

  const provinceCodes = new Set(
    provinces.map((province) => province.province_code),
  )

  function resolveProvince(key: string) {
    const value = params.get(key)

    return value !== null && provinceCodes.has(value)
      ? value
      : null
  }

  function resolveYear(
    key: string,
    fallback: number | null,
  ) {
    const raw = params.get(key)

    if (!raw || !/^\d{4}$/.test(raw)) {
      return fallback
    }

    const value = Number(raw)

    return years.includes(value)
      ? value
      : fallback
  }

  const province = resolveProvince('landProvince')

  const comparison = resolveProvince(
    'landComparisonProvince',
  )

  let yearStart = resolveYear(
    'landYearStart',
    years[0] ?? null,
  )

  let yearEnd = resolveYear(
    'landYearEnd',
    years.at(-1) ?? null,
  )

  if (
    yearStart !== null &&
    yearEnd !== null &&
    yearStart > yearEnd
  ) {
    [yearStart, yearEnd] = [yearEnd, yearStart]
  }

  return {
    province,
    comparisonProvince:
      comparison !== province ? comparison : null,
    yearStart,
    yearEnd,
    unit: params.get('landUnit') === 'da'
      ? 'da'
      : 'ha',
  }
}

export function writeLandAnalysisFilters(
  params: URLSearchParams,
  filters: LandAnalysisFilters,
): URLSearchParams {
  const next = new URLSearchParams(params)

  const values = {
    landProvince: filters.province,
    landComparisonProvince: filters.comparisonProvince,
    landYearStart: filters.yearStart,
    landYearEnd: filters.yearEnd,
    landUnit: filters.unit,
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
