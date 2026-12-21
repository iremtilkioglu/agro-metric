import { PageHeader } from '../../components/ui/PageHeader'
import { PageLayout } from '../../components/ui/PageLayout'
import { useTranslation } from 'react-i18next'
import { AsyncState } from '../../components/ui/AsyncState'
import { useLandAnalysisFilters } from '../../hooks/useLandAnalysisFilters'
import { LandAnalysisFilters } from './components/LandAnalysisFilters'
import { LandAnalysisResults } from './components/LandAnalysisResults'

export default function LandPage() {
  const { t } = useTranslation()
  const analysis = useLandAnalysisFilters()

  return (
    <PageLayout>
      <PageHeader
        eyebrow={t('pageHeaders.land.eyebrow')}
        title={t('navigation.land')}
        description={t('pageHeaders.land.description')}
        variant="land"
      />
      {analysis.isError ? (
        <AsyncState
          state="error"
          onRetry={analysis.retry}
        />
      ) : analysis.isPending ? (
        <AsyncState state="loading" />
      ) : analysis.isReady ? (
        <>
          <LandAnalysisFilters analysis={analysis} />
          <LandAnalysisResults analysis={analysis} />
        </>
      ) : (
        <AsyncState state="empty" />
      )}
    </PageLayout>
  )
}
