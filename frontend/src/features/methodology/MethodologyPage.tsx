import { PageHeader } from '../../components/ui/PageHeader'
import { PageLayout } from '../../components/ui/PageLayout'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { AsyncState } from '../../components/ui/AsyncState'
import { overviewQueryOptions } from '../../lib/api/queries'
import { CoverageSummary } from './components/CoverageSummary'
import { DatasetInventory } from './components/DatasetInventory'
import { MethodologyReport } from './components/MethodologyReport'
import styles from './MethodologyPage.module.css'

export default function MethodologyPage() {
  const { t } = useTranslation()
  const query = useQuery(overviewQueryOptions())

  const coverage = query.data ? (
    <>
      {query.isError && (
        <p role="status" className={styles.notice}>
          {t('overview.refreshError')}
        </p>
      )}

      <CoverageSummary data={query.data} />
    </>
  ) : query.isPending ? (
    <AsyncState state="loading" />
  ) : query.isError ? (
    <AsyncState
      state="error"
      onRetry={() => void query.refetch()}
    />
  ) : (
    <AsyncState state="empty" />
  )

  return (
    <PageLayout>
      <PageHeader
        eyebrow={t('methodology.eyebrow')}
        title={t('navigation.methodology')}
        description={t('methodology.description')}
        variant="methodology"
      />

      <MethodologyReport
        inventory={<DatasetInventory data={query.data} />}
        coverage={coverage}
      />
    </PageLayout>
  )
}
