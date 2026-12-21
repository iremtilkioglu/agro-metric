import { useCallback, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import {
  provincesQueryOptions,
  yearsQueryOptions,
} from '../lib/api/queries'
import {
  resolveLandAnalysisFilters,
  writeLandAnalysisFilters,
} from '../lib/filters/land-analysis-filters'
import type {
  LandAnalysisFilters,
} from '../lib/filters/land-analysis-filters'

export function useLandAnalysisFilters() {
  const [params, setParams] = useSearchParams()

  const provinceQuery = useQuery(
    provincesQueryOptions(),
  )

  const yearQuery = useQuery(
    yearsQueryOptions(),
  )

  const provinces = useMemo(
    () => provinceQuery.data ?? [],
    [provinceQuery.data],
  )

  const years = useMemo(
    () => [...new Set(yearQuery.data ?? [])]
      .filter(Number.isSafeInteger)
      .sort((a, b) => a - b),
    [yearQuery.data],
  )

  const filters = useMemo(
    () => resolveLandAnalysisFilters(
      params,
      years,
      provinces,
    ),
    [params, years, provinces],
  )

  const isReady =
    provinceQuery.isSuccess &&
    yearQuery.isSuccess &&
    provinces.length > 0 &&
    filters.yearStart !== null &&
    filters.yearEnd !== null

  const setFilters = useCallback(
    (patch: Partial<LandAnalysisFilters>) => {
      if (!isReady) return

      setParams((currentParams) => {
        const current = resolveLandAnalysisFilters(
          currentParams,
          years,
          provinces,
        )

        const next = writeLandAnalysisFilters(
          currentParams,
          { ...current, ...patch },
        )

        const validated = resolveLandAnalysisFilters(
          next,
          years,
          provinces,
        )

        return writeLandAnalysisFilters(
          next,
          validated,
        )
      })
    },
    [isReady, setParams, years, provinces],
  )

  const resetFilters = useCallback(() => {
    if (!isReady) return

    const defaults = resolveLandAnalysisFilters(
      new URLSearchParams(),
      years,
      provinces,
    )

    setParams((currentParams) =>
      writeLandAnalysisFilters(
        currentParams,
        defaults,
      ),
    )
  }, [isReady, setParams, years, provinces])

  const retry = () => {
    void Promise.all([
      provinceQuery.refetch(),
      yearQuery.refetch(),
    ])
  }

  return {
    filters,
    provinces,
    years,
    setFilters,
    resetFilters,
    retry,
    isReady,
    isPending:
      provinceQuery.isPending ||
      yearQuery.isPending,
    isError:
      provinceQuery.isError ||
      yearQuery.isError,
  }
}
