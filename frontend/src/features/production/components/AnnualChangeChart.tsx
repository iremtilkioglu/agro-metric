import { lazy, Suspense, useId, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Info } from 'lucide-react'
import { AsyncState } from '../../../components/ui/AsyncState'
import { chartColors } from '../../../lib/charts/chart-theme'
import type { ChartOption } from '../../../lib/charts/echarts'
import type { ProductionTrendPoint } from '../../../types/api.generated'
import styles from './AnnualChangeChart.module.css'

const EChart = lazy(
  () => import('../../../components/charts/EChart'),
)

interface AnnualChangeChartProps {
  points: readonly ProductionTrendPoint[]
}

const POSITIVE_COLOR = '#34775B'
const NEGATIVE_COLOR = '#B94338'
const NEUTRAL_COLOR = '#818B94'

export function AnnualChangeChart({
  points,
}: AnnualChangeChartProps) {
  const { t, i18n } = useTranslation()
  const id = useId()

  const locale =
    i18n.language === 'en' ? 'en-US' : 'tr-TR'

  const percent = useMemo(
    () => new Intl.NumberFormat(locale, {
      style: 'percent',
      maximumFractionDigits: 2,
    }),
    [locale],
  )

  const hasComparableData = points.some(
    (point) => point.annual_change_pct !== null,
  )

  const option = useMemo<ChartOption>(() => ({
    grid: {
      top: 24,
      right: 24,
      bottom: 32,
      left: 16,
      containLabel: true,
    },

    aria: {
      enabled: true,
      decal: { show: false },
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
      axisPointer: {
        type: 'shadow',
      },
      formatter: (params) => {
        const item = Array.isArray(params)
          ? params[0]
          : params

        if (!item) return ''

        const point = points[item.dataIndex]

        if (!point) return ''

        return [
          String(point.year),
          point.annual_change_pct === null
            ? t('annualChange.unavailable')
            : `${t('annualChange.title')}: ${
                percent.format(
                  point.annual_change_pct / 100,
                )
              }`,
        ].join(String.fromCharCode(10))
      },
    },

    xAxis: {
      type: 'category',
      data: points.map(
        (point) => String(point.year),
      ),
      axisTick: { show: false },
      axisLine: {
        lineStyle: {
          color: chartColors.border,
        },
      },
      axisLabel: {
        color: chartColors.muted,
        hideOverlap: true,
      },
    },

    yAxis: {
      type: 'value',
      scale: false,
      axisLabel: {
        color: chartColors.muted,
        formatter: (value: number) =>
          percent.format(value / 100),
      },
      splitLine: {
        lineStyle: {
          color: chartColors.border,
          type: 'dashed',
        },
      },
    },

    series: [{
      name: t('annualChange.title'),
      type: 'bar',
      barMaxWidth: 48,
      data: points.map((point) => {
        const value = point.annual_change_pct

        return {
          value,
          itemStyle: {
            color:
              value === null || value === 0
                ? NEUTRAL_COLOR
                : value > 0
                  ? POSITIVE_COLOR
                  : NEGATIVE_COLOR,
            borderRadius:
              value !== null && value < 0
                ? [0, 0, 3, 3]
                : [3, 3, 0, 0],
          },
        }
      }),
    }],
  }), [points, percent, t])

  return (
    <section
      className={styles.section}
      aria-labelledby={`${id}-heading`}
    >
      <header className={styles.header}>
        <h3 id={`${id}-heading`}>
          {t('annualChange.title')}
        </h3>

        <p>{t('annualChange.description')}</p>
      </header>

      {hasComparableData ? (
        <>
          <Suspense
            fallback={<AsyncState state="loading" />}
          >
            <EChart
              option={option}
              className={styles.chart}
              ariaLabel={t('annualChange.title')}
            />
          </Suspense>

          <div className={styles.legend}>
            <span>
              <i
                className={styles.positive}
                aria-hidden="true"
              />
              {t('annualChange.increase')}
            </span>

            <span>
              <i
                className={styles.negative}
                aria-hidden="true"
              />
              {t('annualChange.decrease')}
            </span>
          </div>
        </>
      ) : (
        <div className={styles.empty}>
          <Info size={24} aria-hidden="true" />

          <div>
            <h4>{t('annualChange.unavailable')}</h4>
            <p>{t('annualChange.emptyDescription')}</p>
          </div>
        </div>
      )}

      <p className={styles.note}>
        {t('annualChange.methodology')}
      </p>
    </section>
  )
}
