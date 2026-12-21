import { skipToken, useQuery } from '@tanstack/react-query'
import { productionTrendQueryOptions } from '../lib/api/queries'
import type { AnalysisFilters } from '../lib/filters/analysis-filters'

export function useProductionTrend(
  filters: AnalysisFilters | null,
) {
  const crop = filters?.crop
  const province = filters?.province

  const options = productionTrendQueryOptions({
    crop_code: crop ?? '',
    province_code: province ?? undefined,
  })

  return useQuery({
    ...options,
    queryFn: crop ? options.queryFn : skipToken,
  })
}
