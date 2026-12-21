import { DeferredRender } from '../../components/ui/DeferredRender'
import { OverviewProductionSection } from './components/OverviewProductionSection'
import { OverviewMapSection } from './components/OverviewMapSection'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { AsyncState } from '../../components/ui/AsyncState'
import { SectionLabel } from '../../components/ui/SectionLabel'
import { ProductionTrendPanel } from '../production/components/ProductionTrendPanel'
import { ProvinceRankingPanel } from '../production/components/ProvinceRankingPanel'
import { overviewQueryOptions } from '../../lib/api/queries'
import { OverviewMetrics } from './components/OverviewMetrics'
import { OverviewHero } from './components/OverviewHero'
import { DataTransparency } from './components/DataTransparency'
import styles from './OverviewPage.module.css'

export default function OverviewPage() {
  const { t } = useTranslation()
  const query = useQuery(overviewQueryOptions())

  return (
    <div className={styles.page}>
      <OverviewHero />

      <div className={styles.editorialBody}>

        <section
          className={styles.datasetSection}
          aria-labelledby="dataset-heading"
        >
          <header className={styles.datasetHeader}>
            <div className={styles.datasetHeading}>
              <SectionLabel>
                {t('overview.dataset.eyebrow')}
              </SectionLabel>

              <h2 id="dataset-heading">
                {t('overview.title')}
              </h2>
            </div>

            <div className={styles.datasetIntro}>
              <p className={styles.pageDescription}>
                {t('overview.dataset.description')}
              </p>

              <p className={styles.source}>
                {t('overview.source')}
              </p>
            </div>
          </header>

        {query.data ? (
          <>
            {query.isError && (
              <p className={styles.refreshNotice} role="status">
                {t('overview.refreshError')}
              </p>
            )}

            <OverviewMetrics data={query.data} />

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
        )}

          <div
            className={styles.sectionDivider}
            aria-hidden="true"
          />

        </section>

        <div
          id="production-analysis"
          className={styles.analysisAnchor}
        >
          <DeferredRender label={t('overview.deferred.production')}>
            <OverviewProductionSection />
          </DeferredRender>
        </div>

        <DeferredRender label={t('overview.deferred.map')}>
          <OverviewMapSection />
        </DeferredRender>

        <div className={styles.analysisWorkspace}>
          <DeferredRender label={t('overview.deferred.trend')}>
            <ProductionTrendPanel />
          </DeferredRender>
        </div>

        <div className={styles.analysisWorkspace}>
          <DeferredRender label={t('overview.deferred.ranking')}>
            <ProvinceRankingPanel />
          </DeferredRender>
        </div>

        <DataTransparency />
      </div>
    </div>
  )
}
