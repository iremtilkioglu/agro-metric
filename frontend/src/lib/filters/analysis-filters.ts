import type {
  CategoryResponse,
  CropResponse,
  ProvinceResponse,
} from '../../types/api.generated'

export interface AnalysisFilters {
  category: string | null
  crop: string | null
  year: number | null
  province: string | null
}

export interface AnalysisMetadata {
  categories: readonly CategoryResponse[]
  crops: readonly CropResponse[]
  years: readonly number[]
  provinces: readonly ProvinceResponse[]
}

export const ANALYSIS_FILTER_KEYS = [
  'category',
  'crop',
  'year',
  'province',
] as const

export type AnalysisScope =
  | 'production'
  | 'map'
  | 'trend'
  | 'ranking'
  | 'explorer'
  | 'productionAnalysis'

export function getAnalysisFilterKey(
  key: keyof AnalysisFilters,
  scope: AnalysisScope,
): string {
  if (scope === 'production') return key

  return scope + key.charAt(0).toUpperCase() + key.slice(1)
}

export function resolveAnalysisFilters(
  params: URLSearchParams,
  metadata: AnalysisMetadata,
  scope: AnalysisScope = 'production',
): AnalysisFilters {
  const defaultCrop = scope !== 'production'
    ? metadata.crops.find(
        (crop) => crop.crop_name === 'Armut',
      )
    : undefined

  const requestedCategory = params.get(
    getAnalysisFilterKey('category', scope),
  )

  const requestedCrop = params.get(
    getAnalysisFilterKey('crop', scope),
  ) ?? defaultCrop?.crop_code ?? null

  const requestedYear = params.get(
    getAnalysisFilterKey('year', scope),
  )

  const requestedProvince = params.get(
    getAnalysisFilterKey('province', scope),
  )

  const availableCategories = metadata.categories.filter(
    (category) =>
      metadata.crops.some(
        (crop) => crop.category_code === category.category_code,
      ),
  )

  const matchedCrop = metadata.crops.find(
    (crop) => crop.crop_code === requestedCrop,
  )

  const matchedCategory = availableCategories.find(
    (category) => category.category_code === requestedCategory,
  )

  const inferredCategory = availableCategories.find(
    (category) =>
      category.category_code === matchedCrop?.category_code,
  )

  const category =
    matchedCategory?.category_code ??
    inferredCategory?.category_code ??
    availableCategories[0]?.category_code ??
    null

  const availableCrops = metadata.crops.filter(
    (crop) => crop.category_code === category,
  )

  const crop =
    availableCrops.find(
      (item) => item.crop_code === requestedCrop,
    )?.crop_code ??
    availableCrops[0]?.crop_code ??
    null

  const validYears = metadata.years.filter(
    (year) => Number.isSafeInteger(year),
  )

  const parsedYear =
    requestedYear !== null && /^\d{4}$/.test(requestedYear)
      ? Number(requestedYear)
      : null

  const year =
    parsedYear !== null && validYears.includes(parsedYear)
      ? parsedYear
      : validYears.length > 0
        ? Math.max(...validYears)
        : null

  const province =
    metadata.provinces.find(
      (item) => item.province_code === requestedProvince,
    )?.province_code ?? null

  return { category, crop, year, province }
}

export function writeAnalysisFilters(
  params: URLSearchParams,
  filters: AnalysisFilters,
  scope: AnalysisScope = 'production',
): URLSearchParams {
  const next = new URLSearchParams(params)

  for (const key of ANALYSIS_FILTER_KEYS) {
    const paramKey = getAnalysisFilterKey(key, scope)
    if (
      ((scope === 'trend' || scope === 'productionAnalysis') &&
        key === 'year') ||
      (scope === 'ranking' && key === 'province')
    ) {
      next.delete(paramKey)
      continue
    }

    const value = filters[key]

    if (value !== null) {
      next.set(paramKey, String(value))
    } else {
      next.delete(paramKey)
    }
  }

  return next
}

export function updateAnalysisFilters(
  current: AnalysisFilters,
  patch: Partial<AnalysisFilters>,
  metadata: AnalysisMetadata,
  scope: AnalysisScope = 'production',
): AnalysisFilters {
  const next = { ...current, ...patch }

  if (
    patch.category !== undefined &&
    patch.category !== current.category &&
    patch.crop === undefined
  ) {
    next.crop = null
  }

  const params = writeAnalysisFilters(
    new URLSearchParams(),
    next,
    scope,
  )

  return resolveAnalysisFilters(params, metadata, scope)
}
