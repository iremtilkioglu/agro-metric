import { useCallback, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import {
  categoriesQueryOptions,
  cropsQueryOptions,
  yearsQueryOptions,
  provincesQueryOptions,
} from '../lib/api/queries'
import {
  resolveAnalysisFilters,
  updateAnalysisFilters,
  writeAnalysisFilters,
} from '../lib/filters/analysis-filters'
import type {
  AnalysisFilters,
  AnalysisMetadata,
  AnalysisScope,
} from '../lib/filters/analysis-filters'

export function useAnalysisFilters(
  scope: AnalysisScope = 'production',
) {
  const [searchParams, setSearchParams] = useSearchParams()

  const categories = useQuery(categoriesQueryOptions())
  const crops = useQuery(cropsQueryOptions())
  const years = useQuery(yearsQueryOptions())
  const provinces = useQuery(provincesQueryOptions())

  const metadata = useMemo<AnalysisMetadata | null>(() => {
    if (
      !categories.data ||
      !crops.data ||
      !years.data ||
      !provinces.data
    ) {
      return null
    }

    return {
      categories: categories.data,
      crops: crops.data,
      years: years.data,
      provinces: provinces.data,
    }
  }, [
    categories.data,
    crops.data,
    years.data,
    provinces.data,
  ])

  const filters = useMemo(
    () =>
      metadata
        ? resolveAnalysisFilters(searchParams, metadata, scope)
        : null,
    [searchParams, metadata, scope],
  )

  const availableCategories = useMemo(
    () =>
      metadata?.categories.filter((category) =>
        metadata.crops.some(
          (crop) => crop.category_code === category.category_code,
        ),
      ) ?? [],
    [metadata],
  )

  const availableCrops = useMemo(
    () =>
      metadata?.crops.filter(
        (crop) => crop.category_code === filters?.category,
      ) ?? [],
    [metadata, filters?.category],
  )

  const availableYears = useMemo(
    () =>
      [...(metadata?.years ?? [])]
        .filter(Number.isSafeInteger)
        .sort((a, b) => b - a),
    [metadata],
  )

  const setFilters = useCallback(
    (patch: Partial<AnalysisFilters>) => {
      if (!metadata) return

      setSearchParams((currentParams) => {
        const current = resolveAnalysisFilters(
          currentParams,
          metadata,
          scope,
        )

        const next = updateAnalysisFilters(
          current,
          patch,
          metadata,
          scope,
        )

        return writeAnalysisFilters(currentParams, next, scope)
      })
    },
    [metadata, setSearchParams, scope],
  )

  const resetFilters = useCallback(() => {
    if (!metadata) return

    const defaults = resolveAnalysisFilters(
      new URLSearchParams(),
      metadata,
      scope,
    )

    setSearchParams((currentParams) =>
      writeAnalysisFilters(currentParams, defaults, scope),
    )
  }, [metadata, setSearchParams, scope])

  const { refetch: refetchCategories } = categories
  const { refetch: refetchCrops } = crops
  const { refetch: refetchYears } = years
  const { refetch: refetchProvinces } = provinces

  const retry = useCallback(async () => {
    await Promise.all([
      refetchCategories(),
      refetchCrops(),
      refetchYears(),
      refetchProvinces(),
    ])
  }, [
    refetchCategories,
    refetchCrops,
    refetchYears,
    refetchProvinces,
  ])

  const isPending =
    categories.isPending ||
    crops.isPending ||
    years.isPending ||
    provinces.isPending

  const isError =
    categories.isError ||
    crops.isError ||
    years.isError ||
    provinces.isError

  const isReady =
    filters !== null &&
    filters.category !== null &&
    filters.crop !== null &&
    filters.year !== null

  return {
    filters,
    metadata,
    availableCategories,
    availableCrops,
    allCrops: metadata?.crops ?? [],
    availableYears,
    availableProvinces: metadata?.provinces ?? [],
    setFilters,
    resetFilters,
    retry,
    isPending,
    isError,
    isReady,
  }
}
