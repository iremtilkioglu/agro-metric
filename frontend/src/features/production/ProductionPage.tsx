import { PageHeader } from '../../components/ui/PageHeader'
import { PageLayout } from '../../components/ui/PageLayout'
import { useTranslation } from 'react-i18next'
import { AsyncState } from '../../components/ui/AsyncState'
import { useProductionAnalysisFilters } from '../../hooks/useProductionAnalysisFilters'
import { ProductionAnalysisFilters } from './components/ProductionAnalysisFilters'
import { ProductionAnalysisResults } from './components/ProductionAnalysisResults'
import { ProductionHeatmap } from './components/ProductionHeatmap'

export default function ProductionPage() {
  const { t } = useTranslation()
  const analysis = useProductionAnalysisFilters()

  return (
    <PageLayout>
      <PageHeader
        eyebrow={t('pageHeaders.production.eyebrow')}
        title={t('navigation.production')}
        description={t('pageHeaders.production.description')}
        variant="production"
      />

      {analysis.isReady ? (
        <>
          <ProductionAnalysisFilters analysis={analysis} />
          <ProductionAnalysisResults analysis={analysis} />
          <ProductionHeatmap analysis={analysis} />
        </>
      ) : (
        <AsyncState
          state={
            analysis.isError
              ? 'error'
              : analysis.isPending
                ? 'loading'
                : 'empty'
          }
          onRetry={analysis.retry}
        />
      )}
    </PageLayout>
  )
}
