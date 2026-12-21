import { useTranslation } from 'react-i18next'
import { Info } from 'lucide-react'
import { AsyncState } from '../../../components/ui/AsyncState'
import { useLandAnalysis } from '../../../hooks/useLandAnalysis'
import type { useLandAnalysisFilters } from '../../../hooks/useLandAnalysisFilters'
import { LandPeriodSummary } from './LandPeriodSummary'
import { LandTrendCharts } from './LandTrendCharts'
import { LandAnnualTable } from './LandAnnualTable'
import styles from './LandAnalysisResults.module.css'

interface Props {
  analysis: ReturnType<typeof useLandAnalysisFilters>
}

export function LandAnalysisResults({
  analysis,
}: Props) {
  const { t } = useTranslation()
  const { filters } = analysis

  const {
    primary,
    comparison,
    isReady,
  } = useLandAnalysis(filters)

  if (!isReady) return null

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

  if (!primary.data || primary.data.data.length === 0) {
    return <AsyncState state="empty" />
  }

  const comparisonData =
    filters.comparisonProvince !== null &&
    comparison.isSuccess &&
    comparison.data.data.length > 0
      ? comparison.data
      : undefined

  return (
    <div className={styles.results}>
      <div className={styles.summaries}>
        <LandPeriodSummary
          trend={primary.data}
          unit={filters.unit}
        />

        {filters.comparisonProvince !== null && (
          comparison.isError ? (
            <AsyncState
              state="error"
              onRetry={() => void comparison.refetch()}
            />
          ) : comparison.isPending ? (
            <AsyncState state="loading" />
          ) : comparisonData ? (
            <LandPeriodSummary
              trend={comparisonData}
              unit={filters.unit}
              comparison
            />
          ) : (
            <AsyncState state="empty" />
          )
        )}
      </div>

      <LandTrendCharts
        primary={primary.data}
        comparison={comparisonData}
        unit={filters.unit}
      />

      <LandAnnualTable
        primary={primary.data}
        comparison={comparisonData}
        unit={filters.unit}
      />

      <aside className={styles.methodology}>
        <Info size={22} aria-hidden="true" />

        <div>
          <h2>{t('landAnalysis.methodology.title')}</h2>
          <p>{t('landAnalysis.methodology.description')}</p>
        </div>
      </aside>
    </div>
  )
}
