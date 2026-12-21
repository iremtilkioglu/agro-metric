import { lazy, Suspense, useId, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { GitCompareArrows, Download, X } from 'lucide-react'
import { exportProductionCsv } from '../../../lib/export/production-csv'
import { AsyncState } from '../../../components/ui/AsyncState'
import { createProvinceComparison } from '../../../lib/spatial/province-comparison'
import { chartColors } from '../../../lib/charts/chart-theme'
import type { ChartOption } from '../../../lib/charts/echarts'
import styles from './ExplorerComparison.module.css'

const EChart = lazy(
  () => import('../../../components/charts/EChart'),
)

interface ExplorerComparisonProps {
  annualResults: Parameters<typeof createProvinceComparison>[0]
  years: readonly number[]
  firstCode: string
  secondCode: string
  firstName: string
  secondName: string
  cropName: string
  year: number
  onClose: () => void
}

export function ExplorerComparison({
  annualResults,
  years,
  firstCode,
  secondCode,
  firstName,
  secondName,
  cropName,
  year,
  onClose,
}: ExplorerComparisonProps) {
  const { t, i18n } = useTranslation()
  const id = useId()

  const comparison = useMemo(
    () => createProvinceComparison(
      annualResults,
      years,
      firstCode,
      secondCode,
      year,
    ),
    [annualResults, years, firstCode, secondCode, year],
  )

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

  const option = useMemo<ChartOption>(() => ({
    color: [
      chartColors.production,
      chartColors.secondary,
    ],
    grid: {
      top: 48,
      right: 24,
      bottom: 24,
      left: 12,
      containLabel: true,
    },
    legend: {
      top: 4,
      selectedMode: false,
      textStyle: { color: chartColors.text },
    },
    tooltip: {
      trigger: 'axis',
      renderMode: 'richText',
      confine: true,
      valueFormatter: (value) =>
        typeof value === 'number'
          ? number.format(value)
          : '—',
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: comparison?.points.map(
        (point) => String(point.year),
      ) ?? [],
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
        formatter: (value: number) => number.format(value),
      },
      splitLine: {
        lineStyle: {
          color: chartColors.border,
          type: 'dashed',
        },
      },
    },
    series: [
      {
        name: firstName,
        type: 'line',
        data: comparison?.points.map(
          (point) => point.first,
        ) ?? [],
        connectNulls: false,
        smooth: false,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { width: 3 },
      },
      {
        name: secondName,
        type: 'line',
        data: comparison?.points.map(
          (point) => point.second,
        ) ?? [],
        connectNulls: false,
        smooth: false,
        symbol: 'diamond',
        symbolSize: 7,
        lineStyle: {
          width: 3,
          type: 'dashed',
        },
      },
    ],
  }), [comparison, firstName, secondName, number])

  if (!comparison) return null

  const format = (value: number | null | undefined) =>
    value == null ? '—' : number.format(value)

  const formatShare = (value: number | null | undefined) =>
    value == null ? '—' : percent.format(value / 100)

  const formatStatus = (status: string | undefined) =>
    status ? t(`mapExplorer.status.${status}`) : '—'

  const { first, second, difference, points } = comparison

  const rows = [
    {
      label: t('mapExplorer.comparison.production'),
      first: format(first?.production_tonnes),
      second: format(second?.production_tonnes),
    },
    {
      label: t('mapExplorer.comparison.share'),
      first: formatShare(first?.production_share_pct),
      second: formatShare(second?.production_share_pct),
    },
    {
      label: t('mapExplorer.comparison.rank'),
      first: format(first?.rank),
      second: format(second?.rank),
    },
    {
      label: t('mapExplorer.comparison.status'),
      first: formatStatus(first?.value_status),
      second: formatStatus(second?.value_status),
    },
  ]

  const hasNumericData = points.some(
    (point) => point.first !== null || point.second !== null,
  )

  return (
    <section
      className={styles.panel}
      aria-labelledby={id}
    >
      <header className={styles.header}>
        <div className={styles.identity}>
          <GitCompareArrows size={22} aria-hidden="true" />
          <div>
            <h3 id={id}>
              {t('mapExplorer.comparison.title')}
            </h3>
            <p>{cropName} / {year}</p>
          </div>
        </div>

        <div className={styles.headerActions}>
        <div className={styles.difference}>
          <span>{t('mapExplorer.comparison.difference')}</span>
          <strong>
            {format(difference)}
            {difference !== null && (
              <small> {t('mapExplorer.tonnes')}</small>
            )}
          </strong>
          <span>
            {t('mapExplorer.comparison.differenceNote')}
          </span>
        </div>

          <button
            type="button"
            className={styles.exportButton}
            onClick={() =>
              exportProductionCsv(
                `agro-metric-comparison-${annualResults[0]?.crop_code ?? 'production'}-${firstCode}-${secondCode}`,
                annualResults,
                [firstCode, secondCode],
              )
            }
          >
            <Download size={18} aria-hidden="true" />
            {t('mapExplorer.export.csv')}
          </button>

          <button
            type="button"
            className={styles.close}
            aria-label={t('mapExplorer.comparison.close')}
            title={t('mapExplorer.comparison.close')}
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className={styles.body}>
        <div className={styles.tableWrap}>
          <table
            className={styles.table}
            aria-label={t('mapExplorer.comparison.title')}
          >
            <thead>
              <tr>
                <th scope="col">
                  {t('mapExplorer.comparison.indicator')}
                </th>
                <th scope="col" className={styles.first}>
                  {firstName}
                </th>
                <th scope="col" className={styles.second}>
                  {secondName}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  <td>{row.first}</td>
                  <td>{row.second}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className={styles.chartSection}>
          <h4>{t('mapExplorer.comparison.trend')}</h4>

          {hasNumericData ? (
            <Suspense fallback={<AsyncState state="loading" />}>
              <EChart
                option={option}
                ariaLabel={
                  `${t('mapExplorer.comparison.trend')}: ` +
                  `${firstName}, ${secondName}`
                }
                className={styles.chart}
              />
            </Suspense>
          ) : (
            <AsyncState state="empty" />
          )}
        </div>
      </div>

      <p className={styles.note}>
        {t('mapExplorer.comparison.missingNote')}
      </p>

      <details className={styles.disclosure}>
        <summary>
          {t('mapExplorer.comparison.table')}
        </summary>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">
                  {t('mapExplorer.comparison.year')}
                </th>
                <th scope="col" className={styles.first}>
                  {firstName}
                </th>
                <th scope="col" className={styles.second}>
                  {secondName}
                </th>
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.year}>
                  <th scope="row">{point.year}</th>
                  <td>{format(point.first)}</td>
                  <td>{format(point.second)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}
