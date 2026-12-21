import { lazy, Suspense, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ChartOption } from '../../../lib/charts/echarts'
import type { ApiResponse } from '../../../lib/api/client'
import { summarizeProductionPeriod } from '../../../lib/analytics/production-period'
import { chartColors } from '../../../lib/charts/chart-theme'
import styles from './ProductionAnalysisResults.module.css'

const EChart = lazy(
  () => import('../../../components/charts/EChart'),
)

type ProductionTrend =
  ApiResponse<'/api/v1/analytics/production-trend'>

type ChartMode = 'tonnes' | 'index'

interface Props {
  primary: ProductionTrend
  comparison?: ProductionTrend
}

export function ProductionComparisonChart({
  primary,
  comparison,
}: Props) {
  const { t, i18n } = useTranslation()
  const [mode, setMode] = useState<ChartMode>('tonnes')

  const chart = useMemo(() => {
    const years = Array.from(
      {
        length: primary.year_end - primary.year_start + 1,
      },
      (_, index) => primary.year_start + index,
    )

    const trends = comparison
      ? [primary, comparison]
      : [primary]

    const number = new Intl.NumberFormat(i18n.language, {
      maximumFractionDigits: 2,
    })

    const series = trends.map((trend, index) => {
      const points = new Map(
        trend.data.map((point) => [
          point.year,
          point.reported_production_tonnes,
        ]),
      )

      const indexPoints = new Map(
        summarizeProductionPeriod(trend).index.map(
          (point) => [point.year, point.value],
        ),
      )

      const values = mode === 'index'
        ? indexPoints
        : points

      const color = index === 0
        ? chartColors.production
        : chartColors.secondary

      return {
        name: trend.crop_name,
        type: 'line' as const,
        data: years.map(
          (year) => values.get(year) ?? null,
        ),
        connectNulls: false,
        smooth: false,
        symbol: index === 0 ? 'circle' : 'diamond',
        symbolSize: 7,
        itemStyle: { color },
        lineStyle: {
          color,
          width: 3,
          type: index === 0
            ? 'solid' as const
            : 'dashed' as const,
        },
      }
    })

    const option: ChartOption = {
      aria: { enabled: true },
      grid: {
        top: 55,
        right: 24,
        bottom: 48,
        left: 12,
        containLabel: true,
      },
      legend: {
        top: 0,
        selectedMode: false,
      },
      tooltip: {
        trigger: 'axis',
        renderMode: 'richText',
        confine: true,
        valueFormatter: (value) =>
          typeof value === 'number'
            ? number.format(value) +
              (mode === 'tonnes'
                ? ' ' + t('productionAnalysis.results.tonnes')
                : '')
            : '—',
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: years.map(String),
        axisLabel: { hideOverlap: true },
      },
      yAxis: {
        type: 'value',
        min: 0,
        axisLabel: {
          formatter: (value: number) =>
            number.format(value),
        },
        splitLine: {
          lineStyle: { type: 'dashed' },
        },
      },
      series,
    }

    return {
      option,
      hasData: series.some(
        (item) => item.data.some((value) => value !== null),
      ),
    }
  }, [primary, comparison, mode, i18n.language, t])

  return (
    <section className={styles.chartPanel}>
      <header className={styles.chartHeader}>
        <div>
          <h2>
            {t('productionAnalysis.results.chartTitle')}
          </h2>
          <p>
            {t('productionAnalysis.results.chartDescription')}
          </p>
        </div>

        <div
          className={styles.chartModes}
          role="group"
          aria-label={t('productionAnalysis.results.chartMode')}
        >
          {(['tonnes', 'index'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => setMode(value)}
            >
              {t(`productionAnalysis.results.modes.${value}`)}
            </button>
          ))}
        </div>
      </header>

      {chart.hasData ? (
        <div className={styles.chart}>
          <Suspense fallback={
            <p role="status">
              {t('productionAnalysis.results.loading')}
            </p>
          }>
            <EChart
              option={chart.option}
              ariaLabel={[
                t('productionAnalysis.results.chartTitle'),
                primary.crop_name,
                comparison?.crop_name,
                `${primary.year_start}–${primary.year_end}`,
                t(`productionAnalysis.results.modes.${mode}`),
              ].filter(Boolean).join(' · ')}
            />
          </Suspense>
        </div>
      ) : (
        <p className={styles.empty} role="status">
          {t('productionAnalysis.results.noData')}
        </p>
      )}

      <p className={styles.chartNote}>
        {t(
          mode === 'index'
            ? 'productionAnalysis.results.indexNote'
            : 'productionAnalysis.results.tonnesNote',
        )}
      </p>
    </section>
  )
}
