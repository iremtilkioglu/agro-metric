import { skipToken, useQuery } from '@tanstack/react-query'
import { landTrendQueryOptions } from '../lib/api/queries'

interface LandAnalysisInput {
  province: string | null
  comparisonProvince: string | null
  yearStart: number | null
  yearEnd: number | null
}

export function useLandAnalysis({
  province,
  comparisonProvince,
  yearStart,
  yearEnd,
}: LandAnalysisInput) {
  const isReady =
    yearStart !== null &&
    yearEnd !== null &&
    yearStart <= yearEnd

  const period = {
    year_start: yearStart ?? undefined,
    year_end: yearEnd ?? undefined,
  }

  const primaryOptions = landTrendQueryOptions({
    ...period,
    province_code: province ?? undefined,
  })

  const comparisonOptions = landTrendQueryOptions({
    ...period,
    province_code: comparisonProvince ?? undefined,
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
      comparisonProvince !== null &&
      comparisonProvince !== province
        ? comparisonOptions.queryFn
        : skipToken,
  })

  return {
    primary,
    comparison,
    isReady,
  }
}
