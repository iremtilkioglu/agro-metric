import { skipToken, useQuery } from '@tanstack/react-query'
import { productionTrendQueryOptions } from '../lib/api/queries'

interface ProductionAnalysisInput {
  crop: string | null
  comparisonCrop: string | null
  province: string | null
  yearStart: number | null
  yearEnd: number | null
}

export function useProductionAnalysis({
  crop,
  comparisonCrop,
  province,
  yearStart,
  yearEnd,
}: ProductionAnalysisInput) {
  const isReady =
    crop !== null &&
    yearStart !== null &&
    yearEnd !== null &&
    yearStart <= yearEnd

  const primaryOptions = productionTrendQueryOptions({
    crop_code: crop ?? '',
    province_code: province ?? undefined,
    year_start: yearStart ?? undefined,
    year_end: yearEnd ?? undefined,
  })

  const comparisonOptions = productionTrendQueryOptions({
    crop_code: comparisonCrop ?? '',
    province_code: province ?? undefined,
    year_start: yearStart ?? undefined,
    year_end: yearEnd ?? undefined,
  })

  const primary = useQuery({
    ...primaryOptions,
    queryFn: isReady
      ? primaryOptions.queryFn
      : skipToken,
  })

  const comparison = useQuery({
    ...comparisonOptions,
    queryFn:
      isReady &&
      comparisonCrop !== null &&
      comparisonCrop !== crop
        ? comparisonOptions.queryFn
        : skipToken,
  })

  return {
    primary,
    comparison,
    isReady,
  }
}
