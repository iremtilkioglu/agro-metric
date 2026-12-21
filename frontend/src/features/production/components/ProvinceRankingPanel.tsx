import { lazy, Suspense, useId, useMemo } from 'react'
import { Info, Table2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AsyncState } from '../../../components/ui/AsyncState'
import { SectionLabel } from '../../../components/ui/SectionLabel'
import { CropSelector } from '../../../components/filters/CropSelector'
import { useAnalysisFilters } from '../../../hooks/useAnalysisFilters'
import { useProvinceRanking } from '../../../hooks/useProvinceRanking'
import { chartColors } from '../../../lib/charts/chart-theme'
import type { ChartOption } from '../../../lib/charts/echarts'
import styles from './ProductionTrendPanel.module.css'
import rankingStyles from './ProvinceRankingPanel.module.css'

const EChart = lazy(
  () => import('../../../components/charts/EChart'),
)

export function ProvinceRankingPanel() {
  const { t, i18n } = useTranslation()
  const id = useId()
  const locale = i18n.language === 'en' ? 'en-US' : 'tr-TR'

  const analysis = useAnalysisFilters('ranking')

  const query = useProvinceRanking(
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

  const rows = useMemo(
    () => data?.data ?? [],
    [data],
  )

  const leader = rows[0]

  const option = useMemo<ChartOption>(() => ({
    grid: {
      top: 16,
      right: 24,
      bottom: 24,
      left: 8,
      containLabel: true,
    },

    tooltip: {
      trigger: 'axis',
      renderMode: 'richText',
      confine: true,
      axisPointer: { type: 'shadow' },
      formatter: (params) => {
        const item = Array.isArray(params)
          ? params[0]
          : params

        if (!item) return ''

        const row = rows[item.dataIndex]

        if (!row) return ''

        return [
          `${row.rank}. ${row.province_name}`,
          `${t('productionTrend.production')}: ${
            number.format(row.production_tonnes)
          } ${t('productionMap.tonnes')}`,
          `${t('provinceRanking.share')}: ${
            row.production_share_pct === null
              ? '—'
              : percent.format(row.production_share_pct / 100)
          }`,
        ].join(String.fromCharCode(10))
      },
    },

    xAxis: {
      type: 'value',
      min: 0,
      axisLabel: {
        color: chartColors.muted,
        hideOverlap: true,
        formatter: (value: number) => number.format(value),
      },
      splitLine: {
        lineStyle: {
          color: chartColors.border,
          type: 'dashed',
        },
      },
    },

    yAxis: {
      type: 'category',
      inverse: true,
      data: rows.map(
        (row) => `${row.rank}. ${row.province_name}`,
      ),
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: {
        color: chartColors.text,
      },
    },

    aria: {
      enabled: true,
      decal: { show: false },
    },

    series: [{
      name: t('productionTrend.production'),
      type: 'bar',
      barMaxWidth: 24,
      data: rows.map((row) => ({
        value: row.production_tonnes,
        itemStyle: {
          color: row.rank === 1
            ? '#174C38'
            : '#86A88D',
          borderRadius: [0, 3, 3, 0],
        },
      })),
    }],
  }), [rows, t, number, percent])

  return (
    <section
      className={styles.section}
      aria-labelledby={`${id}-heading`}
    >
      <header className={styles.header}>
        <div className={styles.heading}>
          <SectionLabel>
            {t('provinceRanking.eyebrow')}
          </SectionLabel>

          <h2 id={`${id}-heading`}>
            {t('provinceRanking.title')}
          </h2>
        </div>

        <p className={styles.intro}>
          {t('provinceRanking.description')}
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
              <label htmlFor={`${id}-year`}>
                {t('productionTrend.year')}
              </label>

              <select
                id={`${id}-year`}
                value={analysis.filters.year ?? ''}
                onChange={(event) =>
                  analysis.setFilters({
                    year: Number(event.target.value),
                  })
                }
              >
                {analysis.availableYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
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
            {data ? (
              <>
                {query.isError && (
                  <p role="status" className={styles.notice}>
                    {t('overview.refreshError')}
                  </p>
                )}

                <div className={styles.chartHeader}>
                  <p className={styles.context}>
                    {data.crop_name} · {data.year}
                  </p>

                  <span className={styles.period}>
                    {t('provinceRanking.returnedCount', {
                      count: rows.length,
                    })}
                  </span>
                </div>

                <dl className={styles.metrics}>
                  <div className={styles.metric}>
                    <dt>{t('provinceRanking.leader')}</dt>

                    <dd className={rankingStyles.leader}>
                      {leader && leader.production_tonnes > 0
                        ? leader.province_name
                        : '—'}
                    </dd>

                    <span className={styles.metricMeta}>
                      {leader
                        ? `${number.format(
                            leader.production_tonnes,
                          )} ${t('productionMap.tonnes')}`
                        : '—'}
                    </span>
                  </div>

                  <div className={styles.metric}>
                    <dt>{t('provinceRanking.share')}</dt>

                    <dd className={styles.metricValue}>
                      {leader?.production_share_pct == null
                        ? '—'
                        : percent.format(
                            leader.production_share_pct / 100,
                          )}
                    </dd>

                    <span className={styles.metricMeta}>
                      {t('provinceRanking.shareContext')}
                    </span>
                  </div>

                  <div className={styles.metric}>
                    <dt>{t('productionTrend.coverage')}</dt>

                    <dd className={styles.metricValue}>
                      {data.provinces_with_numeric_data}
                      {' / '}
                      {data.expected_province_count}
                    </dd>

                    <span className={styles.metricMeta}>
                      {percent.format(
                        data.coverage_percentage / 100,
                      )}
                    </span>
                  </div>
                </dl>

                {rows.length > 0 ? (
                  <Suspense
                    fallback={<AsyncState state="loading" />}
                  >
                    <EChart
                      option={option}
                      className={rankingStyles.chart}
                      ariaLabel={`${data.crop_name}, ${data.year}. ${
                        t('provinceRanking.title')
                      }`}
                    />
                  </Suspense>
                ) : (
                  <p className={styles.empty}>
                    {t('provinceRanking.noNumericData')}
                  </p>
                )}

                <div className={styles.insight}>
                  <Info size={20} aria-hidden="true" />

                  <div>
                    <h3>{t('provinceRanking.methodologyTitle')}</h3>
                    <p>{t('provinceRanking.methodology')}</p>
                  </div>
                </div>

                {!data.is_complete_coverage && (
                  <p className={styles.notice}>
                    <Info size={18} aria-hidden="true" />
                    {t('provinceRanking.coverageNotice', {
                      count: data.missing_count + data.absent_count,
                    })}
                  </p>
                )}

                {rows.length > 0 && (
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
                          {data.crop_name} · {data.year}
                        </caption>

                        <thead>
                          <tr>
                            <th scope="col">
                              {t('provinceRanking.rank')}
                            </th>
                            <th scope="col">
                              {t('provinceRanking.province')}
                            </th>
                            <th scope="col">
                              {t('productionTrend.legend')}
                            </th>
                            <th scope="col">
                              {t('provinceRanking.share')}
                            </th>
                          </tr>
                        </thead>

                        <tbody>
                          {rows.map((row) => (
                            <tr key={row.province_code}>
                              <td>{row.rank}</td>
                              <th scope="row">
                                {row.province_name}
                              </th>
                              <td>
                                {number.format(
                                  row.production_tonnes,
                                )}
                              </td>
                              <td>
                                {row.production_share_pct === null
                                  ? '—'
                                  : percent.format(
                                      row.production_share_pct / 100,
                                    )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                )}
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
