import { AsyncState } from '../../../components/ui/AsyncState'
import { useProductionAnalysis } from '../../../hooks/useProductionAnalysis'
import type { useProductionAnalysisFilters } from '../../../hooks/useProductionAnalysisFilters'
import { ProductionPeriodSummary } from './ProductionPeriodSummary'
import { ProductionComparisonChart } from './ProductionComparisonChart'
import styles from './ProductionAnalysisResults.module.css'

interface Props {
  analysis: ReturnType<typeof useProductionAnalysisFilters>
}

export function ProductionAnalysisResults({
  analysis,
}: Props) {
  const { filters, period } = analysis

  const { primary, comparison, isReady } =
    useProductionAnalysis({
      crop: filters?.crop ?? null,
      comparisonCrop: period.comparisonCrop,
      province: filters?.province ?? null,
      yearStart: period.yearStart,
      yearEnd: period.yearEnd,
    })

  if (!isReady) {
    return <AsyncState state="empty" />
  }

  if (primary.isError) {
    return (
      <AsyncState
        state="error"
        onRetry={() => void primary.refetch()}
      />
    )
  }

  if (primary.isPending) {
    return <AsyncState state="loading" />
  }

  if (!primary.data) {
    return <AsyncState state="empty" />
  }

  const comparisonData = period.comparisonCrop
    ? comparison.data
    : undefined

  return (
    <div className={styles.results}>
      <div className={styles.summaries}>
        <ProductionPeriodSummary trend={primary.data} />

        {comparisonData && (
          <ProductionPeriodSummary
            trend={comparisonData}
            comparison
          />
        )}

        {period.comparisonCrop && comparison.isPending && (
          <AsyncState state="loading" />
        )}

        {period.comparisonCrop && comparison.isError && (
          <AsyncState
            state="error"
            onRetry={() => void comparison.refetch()}
          />
        )}
      </div>

      <ProductionComparisonChart
        primary={primary.data}
        comparison={comparisonData}
      />
    </div>
  )
}
