import { useTranslation } from 'react-i18next'
import { AsyncState } from '../../../components/ui/AsyncState'
import { SectionLabel } from '../../../components/ui/SectionLabel'
import { AnalysisFilters } from '../../../components/filters/AnalysisFilters'
import { useAnalysisFilters } from '../../../hooks/useAnalysisFilters'
import { useProductionMap } from '../../../hooks/useProductionMap'
import { ProductionSummary } from '../../production/components/ProductionSummary'
import styles from '../OverviewPage.module.css'

export function OverviewProductionSection() {
  const { t } = useTranslation()
  const analysis = useAnalysisFilters('production')

  const production = useProductionMap(
    analysis.isReady ? analysis.filters : null,
  )

  return (
<section
          className={styles.analysisWorkspace}
          aria-labelledby="production-heading"
        >
          <header className={styles.datasetHeader}>
            <div className={styles.datasetHeading}>
              <SectionLabel>
                {t('overview.production.eyebrow')}
              </SectionLabel>

              <h2 id="production-heading">
                {t('overview.production.title')}
              </h2>
            </div>

            <div className={styles.datasetIntro}>
              <p className={styles.pageDescription}>
                {t('overview.production.description')}
              </p>
            </div>
          </header>
          {analysis.filters && analysis.isReady ? (
            <>
              {analysis.isError && (
                <p className={styles.refreshNotice} role="status">
                  {t('overview.refreshError')}
                </p>
              )}

              <AnalysisFilters
                filters={analysis.filters}
                categories={analysis.availableCategories}
                crops={analysis.allCrops}
                years={analysis.availableYears}
                onChange={analysis.setFilters}
                onReset={analysis.resetFilters}
              />
            </>
          ) : analysis.isError ? (
            <AsyncState
              state="error"
              onRetry={() => void analysis.retry()}
            />
          ) : analysis.isPending ? (
            <AsyncState state="loading" />
          ) : (
            <AsyncState state="empty" />
          )}

          {analysis.isReady && (
            production.data ? (
              <>
                {production.isError && (
                  <p className={styles.refreshNotice} role="status">
                    {t('overview.refreshError')}
                  </p>
                )}

                <ProductionSummary data={production.data} />


              </>
            ) : production.isPending ? (
              <AsyncState state="loading" />
            ) : production.isError ? (
              <AsyncState
                state="error"
                onRetry={() => void production.refetch()}
              />
            ) : (
              <AsyncState state="empty" />
            )
          )}

        </section>
  )
}
