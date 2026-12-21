import { createPortal } from 'react-dom'
import { lazy, Suspense, useCallback, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Download } from 'lucide-react'
import { exportProductionCsv } from '../../../lib/export/production-csv'
import { Layers, Box } from 'lucide-react'
import { AsyncState } from '../../../components/ui/AsyncState'
import { useProductionMap } from '../../../hooks/useProductionMap'
import { useExplorerProductionHistory } from '../../../hooks/useExplorerProductionHistory'
import type { useAnalysisFilters } from '../../../hooks/useAnalysisFilters'
import { provinceGeometriesQueryOptions } from '../../../lib/api/queries'
import { toProvinceGeoJSON } from '../../../lib/spatial/province-geometry'
import {
  createExplorerGeoJSON,
  createExplorerScale,
  type ExplorerMode,
} from '../../../lib/spatial/explorer-metrics'
import {
  STATUS_COLORS,
} from '../../../lib/spatial/production-color-scale'
import {
  DEFAULT_BASEMAP,
  EXPLORER_BASEMAPS,
  type ExplorerBasemap,
} from '../../../lib/spatial/explorer-basemaps'
import { ExplorerTimeline } from './ExplorerTimeline'
import { ExplorerComparison } from './ExplorerComparison'
import { ExplorerLayerControls } from './ExplorerLayerControls'
import {
  DEFAULT_EXPLORER_LAYER_SETTINGS,
  type ExplorerLayerSettings,
} from '../../../lib/spatial/explorer-layer-settings'
import styles from './ExplorerWorkspace.module.css'

const ExplorerMap = lazy(
  () => import('../../../components/maps/ExplorerMap'),
)

interface ExplorerWorkspaceProps {
  analysis: ReturnType<typeof useAnalysisFilters>
  comparisonProvince: string | null
  comparisonTarget: HTMLDivElement | null
  onComparisonClose: () => void
}

export function ExplorerWorkspace({
  analysis,
  comparisonProvince,
  comparisonTarget,
  onComparisonClose,
}: ExplorerWorkspaceProps) {
  const { t, i18n } = useTranslation()

  const [mode, setMode] = useState<ExplorerMode>('2d')
  const [basemap, setBasemap] =
    useState<ExplorerBasemap>(DEFAULT_BASEMAP)

  const [layerSettings, setLayerSettings] =
    useState<ExplorerLayerSettings>(
      DEFAULT_EXPLORER_LAYER_SETTINGS,
    )

  const { setFilters } = analysis

  const timelineYears = useMemo(
    () => [...analysis.availableYears].sort((a, b) => a - b),
    [analysis.availableYears],
  )

  const handleYearChange = useCallback(
    (year: number) => setFilters({ year }),
    [setFilters],
  )

  const geometryQuery = useQuery(
    provinceGeometriesQueryOptions(),
  )

  const productionQuery = useProductionMap(
    analysis.filters,
  )

  const history = useExplorerProductionHistory(
    analysis.filters?.crop ?? null,
    analysis.availableYears,
  )

  const reference = useMemo(
    () => history.isComplete
      ? createExplorerScale(history.production)
      : null,
    [history.isComplete, history.production],
  )

  const geometry = useMemo(
    () => geometryQuery.data
      ? toProvinceGeoJSON(geometryQuery.data)
      : null,
    [geometryQuery.data],
  )

  const mapData = useMemo(
    () => geometry && productionQuery.data && reference
      ? createExplorerGeoJSON(
          geometry,
          productionQuery.data.data,
          reference,
        )
      : null,
    [geometry, productionQuery.data, reference],
  )

  const scale = reference?.colors ?? []

  const number = useMemo(
    () => new Intl.NumberFormat(i18n.language, {
      maximumFractionDigits: 2,
    }),
    [i18n.language],
  )

  const percent = useMemo(
    () => new Intl.NumberFormat(i18n.language, {
      style: 'percent',
      maximumFractionDigits: 2,
    }),
    [i18n.language],
  )

  const selected = productionQuery.data?.data.find(
    (province) =>
      province.province_code === analysis.filters?.province,
  )

  const formatValue = (value: number | null | undefined) =>
    value == null ? '—' : number.format(value)

  const formatPercent = (value: number | null | undefined) =>
    value == null ? '—' : percent.format(value / 100)

  if (!mapData || !productionQuery.data) {
    if (
      geometryQuery.isError ||
      productionQuery.isError ||
      history.isError
    ) {
      return (
        <AsyncState
          state="error"
          onRetry={() => {
            void geometryQuery.refetch()
            void productionQuery.refetch()
            history.retry()
          }}
        />
      )
    }

    return (
      <AsyncState
        state={
          geometryQuery.isPending ||
          productionQuery.isPending ||
          history.isPending
            ? 'loading'
            : 'empty'
        }
      />
    )
  }

  const result = productionQuery.data

  const secondProvince = analysis.availableProvinces.find(
    (province) =>
      province.province_code === comparisonProvince,
  )

  return (
    <section
      className={styles.workspace}
      aria-label={t('mapExplorer.workspace')}
    >
      <div className={styles.toolbar}>
        <div className={styles.context}>
          <span>{t('mapExplorer.workspace')}</span>
          <h2>{result.crop_name} / {result.year}</h2>
        </div>

        <div className={styles.mapControls}>
          <select
            className={styles.basemapSelect}
            aria-label={t('mapExplorer.basemap')}
            name="basemap"
            value={basemap}
            onChange={(event) =>
              setBasemap(event.target.value as ExplorerBasemap)
            }
          >
            {EXPLORER_BASEMAPS.map((item) => (
              <option key={item} value={item}>
                {t(`mapExplorer.basemaps.${item}`)}
              </option>
            ))}
          </select>

        <div
          className={styles.modes}
          role="group"
          aria-label={t('mapExplorer.viewMode')}
        >
          <button
            type="button"
            aria-pressed={mode === '2d'}
            onClick={() => setMode('2d')}
          >
            <Layers size={18} aria-hidden="true" />
            {t('mapExplorer.mode2d')}
          </button>

          <button
            type="button"
            aria-pressed={mode === 'production-3d'}
            onClick={() => setMode('production-3d')}
          >
            <Box size={18} aria-hidden="true" />
            {t('mapExplorer.mode3d')}
          </button>
        </div>

          <ExplorerLayerControls
            settings={layerSettings}
            onChange={setLayerSettings}
          />

          <button
            type="button"
            className={styles.exportButton}
            onClick={() =>
              exportProductionCsv(
                `agro-metric-production-${result.crop_code}-${result.year}`,
                [result],
              )
            }
          >
            <Download size={18} aria-hidden="true" />
            {t('mapExplorer.export.csv')}
          </button>
        </div>
      </div>

      {(geometryQuery.isError || productionQuery.isError) && (
        <p role="status" className={styles.note}>
          {t('overview.refreshError')}
        </p>
      )}

      <div className={styles.layout}>
        <div className={styles.mapColumn}>
          <div className={styles.mapFrame}>
          <Suspense fallback={<AsyncState state="loading" />}>
            <ExplorerMap
              basemap={basemap}
              layerSettings={layerSettings}
              data={mapData}
              mode={mode}
              selectedProvince={analysis.filters?.province ?? null}
              onProvinceSelect={(province) =>
                analysis.setFilters({ province })
              }
            />
          </Suspense>

          <section className={styles.legend}
            aria-label={t('mapExplorer.legend')}
          >
            <details className={styles.legendDisclosure}>
              <summary className={styles.legendSummary}>
                {t('mapExplorer.legend')}
              </summary>
              <div className={styles.legendContent}>
                <p className={styles.note}>
              {t('mapExplorer.periodScale', {
                start: Math.min(...analysis.availableYears),
                end: Math.max(...analysis.availableYears),
              })}
            </p>

            <p className={styles.note}>
              {t('mapExplorer.scaleDescription')}
            </p>

            {reference && reference.maxProduction > 0 && (
              <p className={styles.note}>
                {t('mapExplorer.referenceMaximum', {
                  value: formatValue(reference.maxProduction),
                })}
              </p>
            )}
              </div>
            </details>

            <div className={styles.legendItems}>
              {scale.map((item) => (
                <div key={item.max} className={styles.legendItem}>
                  <span
                    className={styles.swatch}
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  <span>
                    {formatValue(item.min)}
                    {item.min !== item.max
                      ? ` – ${formatValue(item.max)}`
                      : ''}
                  </span>
                </div>
              ))}

              {Object.entries(STATUS_COLORS).map(([status, color]) => (
                <div key={status} className={styles.legendItem}>
                  <span
                    className={styles.swatch}
                    style={{ backgroundColor: color }}
                    aria-hidden="true"
                  />
                  <span>
                    {t(`mapExplorer.status.${status}`)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <ExplorerTimeline
            key={result.crop_code}
            years={timelineYears}
            year={result.year}
            onYearChange={handleYearChange}
          />
          </div>

          {mode === 'production-3d' && (
            <p className={styles.note}>
              {t('mapExplorer.extrusionNote')}
            </p>
          )}
        </div>

        <aside className={styles.details}>
          <div className={styles.detailHeader}>
            <span>{t('mapExplorer.selectedProvince')}</span>

            <h3>
              {selected?.province_name ??
                t('mapExplorer.noSelection')}
            </h3>
          </div>

          {selected ? (
            <div aria-live="polite">
              <dl className={styles.metrics}>
                <div>
                  <dt>{t('mapExplorer.production')}</dt>
                  <dd>
                    {formatValue(selected.production_tonnes)}
                    {selected.production_tonnes != null && (
                      <small> {t('mapExplorer.tonnes')}</small>
                    )}
                  </dd>
                </div>

                <div>
                  <dt>{t('mapExplorer.share')}</dt>
                  <dd>
                    {formatPercent(selected.production_share_pct)}
                  </dd>
                </div>

                <div>
                  <dt>{t('mapExplorer.rank')}</dt>
                  <dd>{formatValue(selected.rank)}</dd>
                </div>

                <div>
                  <dt>{t('mapExplorer.dataStatus')}</dt>
                  <dd className={styles.status}>
                    {t(`mapExplorer.status.${selected.value_status}`)}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <p className={styles.note}>
              {t('mapExplorer.selectHint')}
            </p>
          )}

          <div className={styles.coverage}>
            <span>{t('mapExplorer.coverage')}</span>
            <strong>
              {result.provinces_with_numeric_data}
              {' / '}
              {result.expected_province_count}
            </strong>
            <span>
              {formatPercent(result.coverage_percentage)}
            </span>
          </div>
        </aside>
      </div>

      {selected &&
        secondProvince &&
        selected.province_code !== secondProvince.province_code &&
        history.isComplete &&
        comparisonTarget &&
        createPortal(
          <ExplorerComparison
            annualResults={history.annualResults}
            years={timelineYears}
            firstCode={selected.province_code}
            secondCode={secondProvince.province_code}
            firstName={selected.province_name}
            secondName={secondProvince.province_name}
            cropName={result.crop_name}
            year={result.year}
            onClose={onComparisonClose}
          />,
          comparisonTarget,
        )}
    </section>
  )
}
