import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Info } from 'lucide-react'
import type { LandTrendResponse } from '../../../types/api.generated'
import {
  summarizeLandPeriod,
  type LandUnit,
} from '../../../lib/analytics/land-period'
import styles from './LandAnalysisResults.module.css'

interface Props {
  trend: LandTrendResponse
  unit: LandUnit
  comparison?: boolean
}

export function LandPeriodSummary({
  trend,
  unit,
  comparison = false,
}: Props) {
  const { t, i18n } = useTranslation()

  const summary = useMemo(
    () => summarizeLandPeriod(trend, unit),
    [trend, unit],
  )

  const number = new Intl.NumberFormat(i18n.language, {
    maximumFractionDigits: 2,
  })

  const signed = new Intl.NumberFormat(i18n.language, {
    maximumFractionDigits: 2,
    signDisplay: 'exceptZero',
  })

  const percent = new Intl.NumberFormat(i18n.language, {
    style: 'percent',
    maximumFractionDigits: 2,
    signDisplay: 'exceptZero',
  })

  const formatArea = (
    value: number | null,
    showSign = false,
  ) =>
    value === null
      ? '—'
      : (showSign ? signed : number).format(value)

  const direction =
    summary.absoluteChange === null
      ? 'neutral'
      : summary.absoluteChange > 0
        ? 'positive'
        : summary.absoluteChange < 0
          ? 'negative'
          : 'neutral'

  return (
    <article
      className={styles.summary}
      data-comparison={comparison}
    >
      <header className={styles.summaryHeader}>
        <h3>
          {trend.province_name ??
            t('landAnalysis.filters.national')}
        </h3>

        <p>
          {trend.year_start}–{trend.year_end}
          {' · '}
          {t(`landAnalysis.units.${unit}`)}
        </p>
      </header>

      <dl className={styles.metrics}>
        <div className={styles.metric}>
          <dt>{t('landAnalysis.results.startArea')}</dt>
          <dd>{formatArea(summary.startArea)}</dd>
          <span>{trend.year_start} · {unit}</span>
        </div>

        <div className={styles.metric}>
          <dt>{t('landAnalysis.results.endArea')}</dt>
          <dd>{formatArea(summary.endArea)}</dd>
          <span>{trend.year_end} · {unit}</span>
        </div>

        <div
          className={styles.metric}
          data-direction={direction}
        >
          <dt>{t('landAnalysis.results.netChange')}</dt>
          <dd>
            {formatArea(summary.absoluteChange, true)}
          </dd>
          <span>{unit}</span>
        </div>

        <div
          className={styles.metric}
          data-direction={direction}
        >
          <dt>{t('landAnalysis.results.percentChange')}</dt>
          <dd>
            {summary.percentageChange === null
              ? '—'
              : percent.format(
                  summary.percentageChange / 100,
                )}
          </dd>
        </div>
      </dl>

      <p className={styles.coverage}>
        {t('landAnalysis.results.coverage', {
          complete: summary.completeYears,
          total: summary.expectedYears,
        })}
      </p>

      {!summary.isComplete && (
        <p className={styles.notice}>
          <Info size={18} aria-hidden="true" />
          {t('landAnalysis.results.incomplete')}
        </p>
      )}
    </article>
  )
}
