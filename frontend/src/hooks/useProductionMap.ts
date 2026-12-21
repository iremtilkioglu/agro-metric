import { skipToken, useQuery } from '@tanstack/react-query'
import { productionMapQueryOptions } from '../lib/api/queries'
import type { AnalysisFilters } from '../lib/filters/analysis-filters'

export function useProductionMap(
  filters: AnalysisFilters | null,
) {
  const crop = filters?.crop
  const year = filters?.year

  const options = productionMapQueryOptions({
    crop_code: crop ?? '',
    year: year ?? undefined,
  })

  const isReady = Boolean(crop) && year != null

  return useQuery({
    ...options,
    queryFn: isReady ? options.queryFn : skipToken,
  })
}
