import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { useAnalysisFilters } from './useAnalysisFilters'
import {
  resolveAnalysisFilters,
  updateAnalysisFilters,
  writeAnalysisFilters,
} from '../lib/filters/analysis-filters'
import type { AnalysisFilters } from '../lib/filters/analysis-filters'
import {
  resolveProductionAnalysisPeriod,
  writeProductionAnalysisPeriod,
} from '../lib/filters/production-analysis-filters'
import type {
  ProductionAnalysisPeriod,
} from '../lib/filters/production-analysis-filters'

export function useProductionAnalysisFilters() {
  const analysis = useAnalysisFilters('productionAnalysis')
  const [searchParams, setSearchParams] = useSearchParams()

  const {
    availableYears,
    allCrops,
    filters,
    metadata,
  } = analysis

  const primaryCrop = filters?.crop ?? null

  const period = useMemo(
    () => resolveProductionAnalysisPeriod(
      searchParams,
      availableYears,
      allCrops,
      primaryCrop,
    ),
    [searchParams, availableYears, allCrops, primaryCrop],
  )

  const setPeriod = useCallback(
    (patch: Partial<ProductionAnalysisPeriod>) => {
      if (!metadata) return

      setSearchParams((currentParams) => {
        const current = resolveProductionAnalysisPeriod(
          currentParams,
          availableYears,
          allCrops,
          primaryCrop,
        )

        const nextParams = writeProductionAnalysisPeriod(
          currentParams,
          { ...current, ...patch },
        )

        const validated = resolveProductionAnalysisPeriod(
          nextParams,
          availableYears,
          allCrops,
          primaryCrop,
        )

        return writeProductionAnalysisPeriod(
          nextParams,
          validated,
        )
      })
    },
    [
      metadata,
      availableYears,
      allCrops,
      primaryCrop,
      setSearchParams,
    ],
  )

  const setFilters = useCallback(
    (patch: Partial<AnalysisFilters>) => {
      if (!metadata) return

      setSearchParams((params) => {
        const current = resolveAnalysisFilters(
          params,
          metadata,
          'productionAnalysis',
        )

        const next = updateAnalysisFilters(
          current,
          patch,
          metadata,
          'productionAnalysis',
        )

        const nextPeriod = resolveProductionAnalysisPeriod(
          params,
          availableYears,
          allCrops,
          next.crop,
        )

        return writeProductionAnalysisPeriod(
          writeAnalysisFilters(
            params,
            next,
            'productionAnalysis',
          ),
          nextPeriod,
        )
      })
    },
    [metadata, availableYears, allCrops, setSearchParams],
  )

  const resetFilters = useCallback(() => {
    if (!metadata) return

    const defaults = resolveAnalysisFilters(
      new URLSearchParams(),
      metadata,
      'productionAnalysis',
    )

    const defaultPeriod = resolveProductionAnalysisPeriod(
      new URLSearchParams(),
      availableYears,
      allCrops,
      defaults.crop,
    )

    setSearchParams((params) =>
      writeProductionAnalysisPeriod(
        writeAnalysisFilters(
          params,
          defaults,
          'productionAnalysis',
        ),
        defaultPeriod,
      ),
    )
  }, [metadata, availableYears, allCrops, setSearchParams])

  return {
    ...analysis,
    period,
    setPeriod,
    setFilters,
    resetFilters,
  }
}
