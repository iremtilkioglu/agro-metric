import { skipToken, useQuery } from '@tanstack/react-query'
import { provinceRankingQueryOptions } from '../lib/api/queries'
import type { AnalysisFilters } from '../lib/filters/analysis-filters'

export function useProvinceRanking(
  filters: AnalysisFilters | null,
) {
  const crop = filters?.crop
  const year = filters?.year

  const options = provinceRankingQueryOptions({
    crop_code: crop ?? '',
    year: year ?? undefined,
    limit: 10,
  })

  return useQuery({
    ...options,
    queryFn:
      crop && year != null
        ? options.queryFn
        : skipToken,
  })
}
