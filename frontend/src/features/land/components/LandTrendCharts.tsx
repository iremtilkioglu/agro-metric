import {
  lazy,
  Suspense,
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import type { LandTrendResponse } from '../../../types/api.generated'
import type { ChartOption } from '../../../lib/charts/echarts'
import { chartColors } from '../../../lib/charts/chart-theme'
import {
  getCompleteLandValue,
  summarizeLandPeriod,
  type LandUnit,
} from '../../../lib/analytics/land-period'
import { AsyncState } from '../../../components/ui/AsyncState'
import styles from './LandAnalysisResults.module.css'

const EChart = lazy(
  () => import('../../../components/charts/EChart'),
)

interface Props {
  primary: LandTrendResponse
  comparison?: LandTrendResponse
  unit: LandUnit
}

type ChartMode = 'area' | 'index'

export function LandTrendCharts({
  primary,
  comparison,
  unit,
}: Props) {
  const { t, i18n } = useTranslation()
  const [mode, setMode] = useState<ChartMode>('area')

  const charts = useMemo(() => {
    const years = Array.from(
      {
        length:
          primary.year_end - primary.year_start + 1,
      },
      (_, index) => primary.year_start + index,
    )

    const trends = comparison
      ? [primary, comparison]
      : [primary]

    const number = new Intl.NumberFormat(
      i18n.language,
      { maximumFractionDigits: 2 },
    )

    const names = trends.map(
      (trend) =>
        trend.province_name ??
        t('landAnalysis.filters.national'),
    )

    const colors = [
      chartColors.production,
      chartColors.secondary,
    ]

    const values = trends.map((trend) => {
      const byYear = new Map(
        trend.data.map((point) => [
          point.year,
          point,
        ]),
      )

      const index = new Map(
        summarizeLandPeriod(trend, unit)
          .index.map((point) => [
            point.year,
            point.value,
          ]),
      )

      return years.map((year) =>
        mode === 'index'
          ? index.get(year) ?? null
          : getCompleteLandValue(
              byYear.get(year),
              unit,
            ),
      )
    })

    const changes = trends.map((trend) => {
      const byYear = new Map(
        trend.data.map((point) => [
          point.year,
          point,
        ]),
      )

      return years.map(
        (year) =>
          byYear.get(year)?.annual_change_pct ?? null,
      )
    })

    const trendOption: ChartOption = {
      color: colors,
      grid: {
        top: 55,
        right: 24,
        bottom: 48,
        left: 16,
        containLabel: true,
      },
      legend: {
        top: 4,
        selectedMode: false,
      },
      tooltip: {
        trigger: 'axis',
        renderMode: 'richText',
        valueFormatter: (value) =>
          typeof value === 'number'
            ? number.format(value) +
              (mode === 'area' ? ` ${unit}` : '')
            : '—',
      },
      xAxis: {
        type: 'category',
        data: years.map(String),
        boundaryGap: false,
      },
      yAxis: {
        type: 'value',
        min: mode === 'area' ? 0 : undefined,
        scale: mode === 'index',
        splitLine: {
          lineStyle: {
            color: chartColors.border,
            type: 'dashed',
          },
        },
        axisLabel: {
          formatter: (value: number) =>
            number.format(value),
        },
      },
      series: values.map((data, index) => ({
        name: names[index],
        type: 'line' as const,
        data,
        connectNulls: false,
        smooth: false,
        symbol: index === 0 ? 'circle' : 'diamond',
        symbolSize: 7,
        lineStyle: {
          width: 3,
          type: index === 0 ? 'solid' : 'dashed',
        },
      })),
    }

    const annualOption: ChartOption = {
      color: colors,
      grid: {
        top: 55,
        right: 24,
        bottom: 48,
        left: 16,
        containLabel: true,
      },
      legend: {
        top: 4,
        selectedMode: false,
      },
      tooltip: {
        trigger: 'axis',
        renderMode: 'richText',
        valueFormatter: (value) =>
          typeof value === 'number'
            ? number.format(value) + '%'
            : '—',
      },
      xAxis: {
        type: 'category',
        data: years.map(String),
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          formatter: '{value}%',
        },
        splitLine: {
          lineStyle: {
            color: chartColors.border,
            type: 'dashed',
          },
        },
      },
      series: changes.map((data, index) => ({
        name: names[index],
        type: 'bar' as const,
        barMaxWidth: 36,
        data: data.map((value) => ({
          value,
          itemStyle: {
            color: comparison
              ? colors[index]
              : value !== null && value < 0
                ? chartColors.negative
                : chartColors.positive,
          },
        })),
      })),
    }

    return {
      trendOption,
      annualOption,
      names,
      hasTrend: values.some(
        (series) =>
          series.some((value) => value !== null),
      ),
      hasChanges: changes.some(
        (series) =>
          series.some((value) => value !== null),
      ),
    }
  }, [primary, comparison, unit, mode, t, i18n.language])

  return (
    <>
      <section className={styles.chartPanel}>
        <header className={styles.chartHeader}>
          <div>
            <h2>
              {t('landAnalysis.results.trendTitle')}
            </h2>
            <p>
              {t('landAnalysis.results.trendDescription')}
            </p>
          </div>

          <div
            className={styles.chartModes}
            role="group"
            aria-label={t('landAnalysis.results.chartMode')}
          >
            {(['area', 'index'] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={mode === item}
                onClick={() => setMode(item)}
              >
                {t(`landAnalysis.results.modes.${item}`)}
              </button>
            ))}
          </div>
        </header>

        {charts.hasTrend ? (
          <div className={styles.chart}>
            <Suspense fallback={<AsyncState state="loading" />}>
              <EChart
                option={charts.trendOption}
                ariaLabel={[
                  t('landAnalysis.results.trendTitle'),
                  t(`landAnalysis.results.modes.${mode}`),
                  mode === 'area' ? unit : '',
                  ...charts.names,
                  `${primary.year_start}–${primary.year_end}`,
                ].join(' · ')}
              />
            </Suspense>
          </div>
        ) : (
          <AsyncState state="empty" />
        )}

        <p className={styles.note}>
          {mode === 'index'
            ? t('landAnalysis.results.indexNote')
            : t('landAnalysis.results.areaNote')}
        </p>
      </section>

      <section className={styles.chartPanel}>
        <header className={styles.chartHeader}>
          <div>
            <h2>
              {t('landAnalysis.results.annualTitle')}
            </h2>
            <p>
              {t('landAnalysis.results.annualDescription')}
            </p>
          </div>
        </header>

        {charts.hasChanges ? (
          <div className={styles.chart}>
            <Suspense fallback={<AsyncState state="loading" />}>
              <EChart
                option={charts.annualOption}
                ariaLabel={[
                  t('landAnalysis.results.annualTitle'),
                  ...charts.names,
                  `${primary.year_start}–${primary.year_end}`,
                ].join(' · ')}
              />
            </Suspense>
          </div>
        ) : (
          <AsyncState state="empty" />
        )}

        <p className={styles.note}>
          {t('landAnalysis.results.annualNote')}
        </p>
      </section>
    </>
  )
}
