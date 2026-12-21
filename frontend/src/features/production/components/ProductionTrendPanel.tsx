import {
  lazy,
  Suspense,
  useId,
  useMemo,
} from 'react'
import { Info, Table2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AsyncState } from '../../../components/ui/AsyncState'
import { SectionLabel } from '../../../components/ui/SectionLabel'
import { CropSelector } from '../../../components/filters/CropSelector'
import { useAnalysisFilters } from '../../../hooks/useAnalysisFilters'
import { useProductionTrend } from '../../../hooks/useProductionTrend'
import { chartColors } from '../../../lib/charts/chart-theme'
import type { ChartOption } from '../../../lib/charts/echarts'
import { AnnualChangeChart } from './AnnualChangeChart'
import styles from './ProductionTrendPanel.module.css'

const EChart = lazy(
  () => import('../../../components/charts/EChart'),
)

export function ProductionTrendPanel() {
  const { t, i18n } = useTranslation()
  const id = useId()
  const locale = i18n.language === 'en' ? 'en-US' : 'tr-TR'

  const analysis = useAnalysisFilters('trend')

  const query = useProductionTrend(
    analysis.isReady ? analysis.filters : null,
  )

  const number = useMemo(
    () => new Intl.NumberFormat(locale, {
      maximumFractionDigits: 2,
    }),
    [locale],
  )

  const percent = useMemo(
    () => new Intl.NumberFormat(locale, {
      style: 'percent',
      maximumFractionDigits: 2,
    }),
    [locale],
  )

  const data = query.data

  const points = useMemo(
    () => [...(data?.data ?? [])].sort(
      (a, b) => a.year - b.year,
    ),
    [data],
  )

  const latest = points[points.length - 1]

  const peak = points.reduce<
    (typeof points)[number] | undefined
  >((best, point) => {
    const value = point.reported_production_tonnes

    if (value === null) return best

    if (
      !best ||
      value > (best.reported_production_tonnes ?? -Infinity)
    ) {
      return point
    }

    return best
  }, undefined)

  const annualChange = latest?.annual_change_pct ?? null

  const changeDirection =
    annualChange === null
      ? 'neutral'
      : annualChange > 0
        ? 'positive'
        : annualChange < 0
          ? 'negative'
          : 'neutral'

  const option = useMemo<ChartOption>(() => ({
    grid: {
      top: 32,
      right: 24,
      bottom: 32,
      left: 16,
      containLabel: true,
    },

    tooltip: {
      trigger: 'axis',
      renderMode: 'richText',
      confine: true,
      backgroundColor: chartColors.surface,
      borderColor: chartColors.border,
      textStyle: {
        color: chartColors.text,
      },
      formatter: (params) => {
        const item = Array.isArray(params)
          ? params[0]
          : params

        if (!item) return ''

        const point = points[item.dataIndex]

        if (!point) return ''

        const value =
          point.reported_production_tonnes

        return [
          String(point.year),
          `${t('productionTrend.production')}: ${
            value === null
              ? '—'
              : number.format(value) + ' ' +
                t('productionMap.tonnes')
          }`,
          `${t('productionTrend.coverage')}: ${
            percent.format(
              point.coverage_percentage / 100,
            )
          }`,
        ].join(String.fromCharCode(10))
      },
    },

    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: points.map(
        (point) => String(point.year),
      ),
      axisLine: {
        lineStyle: {
          color: chartColors.border,
        },
      },
      axisTick: { show: false },
      axisLabel: {
        color: chartColors.muted,
        hideOverlap: true,
      },
    },

    yAxis: {
      type: 'value',
      min: 0,
      axisLabel: {
        color: chartColors.muted,
        formatter: (value: number) =>
          number.format(value),
      },
      splitLine: {
        lineStyle: {
          color: chartColors.border,
          type: 'dashed',
        },
      },
    },

    aria: {
      enabled: true,
      decal: { show: false },
    },

    series: [{
      name: t('productionTrend.production'),
      type: 'line',
      data: points.map((point) => ({
        value: point.reported_production_tonnes,
        symbolSize:
          point.year === peak?.year ||
          point.year === latest?.year
            ? 10
            : 6,
        itemStyle: {
          color:
            point.year === latest?.year &&
            changeDirection === 'negative'
              ? '#B94338'
              : chartColors.production,
        },
      })),
      connectNulls: false,
      smooth: false,
      symbol: 'circle',
      symbolSize: 7,
      lineStyle: {
        width: 3,
        color: chartColors.production,
      },
      itemStyle: {
        color: chartColors.production,
      },
      areaStyle: {
        color: chartColors.production,
        opacity: 0.10,
      },
    }],
  }), [points, t, number, percent, peak, latest, changeDirection])

  const hasNumericData = points.some(
    (point) => point.reported_production_tonnes !== null,
  )

  const incompleteCoverage = points.some(
    (point) => !point.is_complete_coverage,
  )

  return (
    <section
      className={styles.section}
      aria-labelledby={`${id}-heading`}
    >
      <header className={styles.header}>
        <div className={styles.heading}>
          <SectionLabel>
            {t('productionTrend.eyebrow')}
          </SectionLabel>

          <h2 id={`${id}-heading`}>
            {t('productionTrend.title')}
          </h2>
        </div>

        <p className={styles.intro}>
          {t('productionTrend.description')}
        </p>
      </header>

      <div className={styles.surface}>
        {analysis.filters && analysis.isReady ? (
          <div className={styles.filters}>
            <CropSelector
              crops={analysis.allCrops}
              category={null}
              value={analysis.filters.crop}
              onChange={(crop) =>
                analysis.setFilters({
                  crop: crop.crop_code,
                  category: crop.category_code,
                })
              }
            />

            <div className={styles.field}>
              <label htmlFor={`${id}-province`}>
                {t('productionTrend.geography')}
              </label>

              <select
                id={`${id}-province`}
                value={analysis.filters.province ?? ''}
                onChange={(event) =>
                  analysis.setFilters({
                    province: event.target.value || null,
                  })
                }
              >
                <option value="">
                  {t('productionTrend.national')}
                </option>

                {analysis.availableProvinces.map(
                  (province) => (
                    <option
                      key={province.province_code}
                      value={province.province_code}
                    >
                      {province.province_name}
                    </option>
                  ),
                )}
              </select>
            </div>
          </div>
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
          <div
            className={styles.results}
            aria-busy={query.isFetching}
          >
            {data && latest ? (
              <>
                {query.isError && (
                  <p role="status" className={styles.notice}>
                    {t('overview.refreshError')}
                  </p>
                )}

                <div className={styles.chartHeader}>
                  <p className={styles.context}>
                    {data.crop_name} · {
                      data.province_name ??
                      t('productionTrend.national')
                    }
                  </p>

                  <span className={styles.period}>
                    {data.year_start} – {data.year_end}
                  </span>
                </div>

                <dl className={styles.metrics}>
                  <div className={styles.metric}>
                    <dt>{latest.year} · {
                      t('productionTrend.production')
                    }</dt>

                    <dd className={styles.metricValue}>
                      {latest.reported_production_tonnes === null
                        ? '—'
                        : number.format(
                            latest.reported_production_tonnes,
                          )}
                    </dd>

                    <span className={styles.metricMeta}>
                      {t('productionMap.tonnes')}
                    </span>
                  </div>

                  <div className={styles.metric}>
                    <dt>
                      {t('productionTrend.annualChange')}
                    </dt>

                    <dd
                      className={styles.metricValue}
                      data-direction={changeDirection}
                    >
                      {annualChange === null
                        ? '—'
                        : percent.format(annualChange / 100)}
                    </dd>

                    <span className={styles.metricMeta}>
                      {t('productionTrend.previousYear', {
                        year: latest.year - 1,
                      })}
                    </span>
                  </div>

                  <div className={styles.metric}>
                    <dt>
                      {t('productionTrend.peakProduction')}
                    </dt>

                    <dd className={styles.metricValue}>
                      {peak?.reported_production_tonnes == null
                        ? '—'
                        : number.format(
                            peak.reported_production_tonnes,
                          )}
                    </dd>

                    <span className={styles.metricMeta}>
                      {peak
                        ? `${peak.year} · ${t('productionMap.tonnes')}`
                        : '—'}
                    </span>
                  </div>
                </dl>

                {hasNumericData ? (
                  <Suspense
                    fallback={<AsyncState state="loading" />}
                  >
                    <EChart
                      option={option}
                      className={styles.trendChart}
                      ariaLabel={
                        `${data.crop_name}, ${
                          data.province_name ??
                          t('productionTrend.national')
                        }, ${data.year_start}–${data.year_end}. ${
                          t('productionTrend.production')
                        }`
                      }
                    />
                  </Suspense>
                ) : (
                  <p className={styles.empty}>
                    {t('productionTrend.noNumericData')}
                  </p>
                )}

                {hasNumericData && (
                  <div className={styles.legend}>
                    <span aria-hidden="true" />
                    {t('productionTrend.legend')}
                  </div>
                )}

                {hasNumericData && (
                  <div className={styles.insight}>
                    <Info size={20} aria-hidden="true" />

                    <div>
                      <h3>
                        {t('productionTrend.insightTitle')}
                      </h3>

                      <p>
                        {annualChange === null
                          ? t('productionTrend.insightUnavailable')
                          : t(
                              annualChange > 0
                                ? 'productionTrend.insightIncrease'
                                : annualChange < 0
                                  ? 'productionTrend.insightDecrease'
                                  : 'productionTrend.insightStable',
                              {
                                year: latest.year,
                                previousYear: latest.year - 1,
                                change: percent.format(
                                  Math.abs(annualChange) / 100,
                                ),
                              },
                            )}
                      </p>
                    </div>
                  </div>
                )}

                {incompleteCoverage && (
                  <p className={styles.notice}>
                    <Info size={18} aria-hidden="true" />
                    {t('productionTrend.coverageNotice')}
                  </p>
                )}

                <AnnualChangeChart points={points} />

                <details className={styles.tableDetails}>
                  <summary>
                    <Table2 size={18} aria-hidden="true" />
                    {t('productionTrend.viewTable')}
                  </summary>

                  <div
                    className={styles.tableScroll}
                    role="region"
                    aria-label={t('productionTrend.viewTable')}
                    tabIndex={0}
                  >
                    <table>
                      <caption>
                        {data.crop_name} · {
                          data.province_name ??
                          t('productionTrend.national')
                        }
                      </caption>

                      <thead>
                        <tr>
                          <th scope="col">
                            {t('productionTrend.year')}
                          </th>
                          <th scope="col">
                            {t('productionTrend.legend')}
                          </th>
                          <th scope="col">
                            {t('productionTrend.coverage')}
                          </th>
                          <th scope="col">
                            {t('productionTrend.annualChange')}
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {points.map((point) => (
                          <tr key={point.year}>
                            <th scope="row">{point.year}</th>
                            <td>
                              {point.reported_production_tonnes === null
                                ? '—'
                                : number.format(
                                    point.reported_production_tonnes,
                                  )}
                            </td>
                            <td>
                              {percent.format(
                                point.coverage_percentage / 100,
                              )}
                            </td>
                            <td
                              data-direction={
                                point.annual_change_pct === null
                                  ? 'neutral'
                                  : point.annual_change_pct > 0
                                    ? 'positive'
                                    : point.annual_change_pct < 0
                                      ? 'negative'
                                      : 'neutral'
                              }
                            >
                              {point.annual_change_pct === null
                                ? '—'
                                : percent.format(
                                    point.annual_change_pct / 100,
                                  )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              </>
            ) : query.isError ? (
              <AsyncState
                state="error"
                onRetry={() => void query.refetch()}
              />
            ) : query.isPending ? (
              <AsyncState state="loading" />
            ) : (
              <AsyncState state="empty" />
            )}
          </div>
        )}
      </div>
    </section>
  )
}
