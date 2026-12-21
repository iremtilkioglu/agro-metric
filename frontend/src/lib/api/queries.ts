import { queryOptions } from '@tanstack/react-query'
import { apiGet } from './client'
import type { ApiPath, ApiQuery } from './client'
import { ApiError } from './errors'

export function apiQueryOptions<P extends ApiPath>(
  path: P,
  query: ApiQuery<P>,
) {
  return queryOptions({
    queryKey: ['api', path, query] as const,
    queryFn: ({ signal }) =>
      apiGet(path, query, { signal }),
    retry: (failureCount, error) => {
      if (error instanceof ApiError) {
        if (error.kind === 'invalid-response') {
          return false
        }

        if (
          error.kind === 'http' &&
          error.status !== null &&
          error.status < 500
        ) {
          return false
        }
      }

      return failureCount < 1
    },
  })
}

export const overviewQueryOptions = () =>
  apiQueryOptions('/api/v1/analytics/overview', {})

export const provincesQueryOptions = () =>
  apiQueryOptions('/api/v1/metadata/provinces', {})

export const provinceGeometriesQueryOptions = () =>
  queryOptions({
    ...apiQueryOptions('/api/v1/spatial/provinces', {}),
    staleTime: Infinity,
    gcTime: 60 * 60 * 1000,
  })

export const categoriesQueryOptions = () =>
  apiQueryOptions('/api/v1/metadata/categories', {})

export const cropsQueryOptions = (
  category?: ApiQuery<'/api/v1/metadata/crops'>['category'],
) =>
  apiQueryOptions(
    '/api/v1/metadata/crops',
    category == null ? {} : { category },
  )

export const yearsQueryOptions = () =>
  apiQueryOptions('/api/v1/metadata/years', {})

export const indicatorsQueryOptions = () =>
  apiQueryOptions('/api/v1/metadata/indicators', {})

export const productionMapQueryOptions = (
  query: ApiQuery<'/api/v1/analytics/production-map'>,
) =>
  apiQueryOptions('/api/v1/analytics/production-map', query)

export const productionTrendQueryOptions = (
  query: ApiQuery<'/api/v1/analytics/production-trend'>,
) =>
  apiQueryOptions('/api/v1/analytics/production-trend', query)

export const provinceRankingQueryOptions = (
  query: ApiQuery<'/api/v1/analytics/province-ranking'>,
) =>
  apiQueryOptions('/api/v1/analytics/province-ranking', query)

export const landTrendQueryOptions = (
  query: ApiQuery<'/api/v1/analytics/land-trend'>,
) =>
  apiQueryOptions('/api/v1/analytics/land-trend', query)
