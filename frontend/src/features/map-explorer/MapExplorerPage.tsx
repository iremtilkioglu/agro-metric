import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MapPinned, SlidersHorizontal } from 'lucide-react'
import { ExplorerFilters } from './components/ExplorerFilters'
import { ExplorerWorkspace } from './components/ExplorerWorkspace'
import { useAnalysisFilters } from '../../hooks/useAnalysisFilters'
import { AsyncState } from '../../components/ui/AsyncState'
import styles from './MapExplorerPage.module.css'

export default function MapExplorerPage() {
  const { t } = useTranslation()
  const analysis = useAnalysisFilters('explorer')
  const filtersId = useId()
  const [filtersOpen, setFiltersOpen] = useState(true)
  const [comparisonProvince, setComparisonProvince] =
    useState<string | null>(null)

  const [comparisonOpen, setComparisonOpen] = useState(false)
  const [comparisonStarted, setComparisonStarted] = useState(false)
  const [comparisonTarget, setComparisonTarget] =
    useState<HTMLDivElement | null>(null)

  const effectiveComparisonProvince =
    analysis.filters?.province &&
    comparisonProvince !== analysis.filters.province
      ? comparisonProvince
      : null

  const showComparison =
    comparisonOpen &&
    comparisonStarted &&
    Boolean(effectiveComparisonProvince)

  useEffect(() => {
    if (!showComparison || !comparisonTarget) return

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    comparisonTarget.scrollIntoView({
      behavior: reducedMotion ? 'instant' : 'smooth',
      block: 'start',
    })
  }, [showComparison, comparisonTarget])

  return (
    <div className={styles.studio}>
      <header className={styles.header}>
        <div className={styles.identity}>
          <span className={styles.mark}>
            <MapPinned size={22} aria-hidden="true" />
          </span>

          <div>
            <span className={styles.eyebrow}>
              {t('pageHeaders.mapExplorer.eyebrow')}
            </span>
            <h1>{t('navigation.mapExplorer')}</h1>
          </div>
        </div>

        {analysis.isReady && (
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={filtersOpen}
            aria-controls={filtersId}
            onClick={() => setFiltersOpen((open) => !open)}
          >
            <SlidersHorizontal size={18} aria-hidden="true" />
            {t('mapExplorer.filtersTitle')}
          </button>
        )}
      </header>

      {analysis.isReady ? (
        <>
        <div
          className={styles.body}
          data-filters-open={filtersOpen}
        >
          <aside
            id={filtersId}
            className={styles.sidebar}
            hidden={!filtersOpen}
          >
            <ExplorerFilters
              analysis={analysis}
              comparisonProvince={effectiveComparisonProvince}
              comparisonOpen={comparisonOpen}
              onComparisonToggle={() => {
                setComparisonOpen((open) => !open)
                setComparisonStarted(false)
              }}
              onComparisonChange={(province) => {
                setComparisonProvince(province)
                setComparisonStarted(false)
              }}
              onComparisonStart={() => setComparisonStarted(true)}
              onComparisonReset={() => {
                setComparisonProvince(null)
                setComparisonStarted(false)
                setComparisonOpen(false)
              }}
            />
          </aside>

          <div className={styles.canvas}>
            <ExplorerWorkspace
              analysis={analysis}
              comparisonProvince={
                showComparison ? effectiveComparisonProvince : null
              }
              comparisonTarget={comparisonTarget}
              onComparisonClose={() => {
                setComparisonStarted(false)
              }}
            />
          </div>
        </div>
        {showComparison && (
          <div
            ref={setComparisonTarget}
            className={styles.comparisonResults}
          />
        )}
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
    </div>
  )
}
