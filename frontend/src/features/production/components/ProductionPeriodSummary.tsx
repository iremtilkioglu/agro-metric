import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Info } from 'lucide-react'
import type { ApiResponse } from '../../../lib/api/client'
import { summarizeProductionPeriod } from '../../../lib/analytics/production-period'
import styles from './ProductionAnalysisResults.module.css'

type ProductionTrend =
  ApiResponse<'/api/v1/analytics/production-trend'>

interface Props {
  trend: ProductionTrend
  comparison?: boolean
}

export function ProductionPeriodSummary({
  trend,
  comparison = false,
}: Props) {
  const { t, i18n } = useTranslation()

  const summary = useMemo(
    () => summarizeProductionPeriod(trend),
    [trend],
  )

  const number = new Intl.NumberFormat(i18n.language, {
    maximumFractionDigits: 2,
  })

  const percent = new Intl.NumberFormat(i18n.language, {
    style: 'percent',
    maximumFractionDigits: 2,
    signDisplay: 'exceptZero',
  })

  const signed = new Intl.NumberFormat(i18n.language, {
    maximumFractionDigits: 2,
    signDisplay: 'exceptZero',
  })

  const format = (value: number | null) =>
    value === null ? '—' : number.format(value)

  const tonnes = t('productionAnalysis.results.tonnes')

  return (
    <article
      className={styles.summary}
      data-comparison={comparison}
    >
      <header className={styles.summaryHeader}>
        <h3>{trend.crop_name}</h3>

        <p>
          {trend.province_name ??
            t('productionAnalysis.filters.national')}
          {' · '}
          {trend.year_start}–{trend.year_end}
        </p>
      </header>

      <dl className={styles.metrics}>
        <div className={styles.metric}>
          <dt>{t('productionAnalysis.results.total')}</dt>
          <dd>{format(summary.total)}</dd>
          <small>{tonnes}</small>
        </div>

        <div className={styles.metric}>
          <dt>{t('productionAnalysis.results.average')}</dt>
          <dd>{format(summary.average)}</dd>
          <small>
            {t('productionAnalysis.results.tonnesPerYear')}
          </small>
        </div>

        <div className={styles.metric}>
          <dt>{t('productionAnalysis.results.change')}</dt>
          <dd
            data-direction={
              summary.percentageChange === null
                ? 'neutral'
                : summary.percentageChange > 0
                  ? 'positive'
                  : summary.percentageChange < 0
                    ? 'negative'
                    : 'neutral'
            }
          >
            {summary.percentageChange === null
              ? '—'
              : percent.format(
                  summary.percentageChange / 100,
                )}
          </dd>

          <small>
            {summary.absoluteChange === null
              ? '—'
              : signed.format(summary.absoluteChange)}
            {' '}{tonnes}
          </small>
        </div>

        <div className={styles.metric}>
          <dt>{t('productionAnalysis.results.peak')}</dt>
          <dd>{summary.peak?.year ?? '—'}</dd>
          <small>
            {format(
              summary.peak?.reported_production_tonnes ??
                null,
            )}
            {' '}{tonnes}
          </small>
        </div>
      </dl>

      <p className={styles.coverage}>
        {t('productionAnalysis.results.coverage', {
          complete: summary.completeYears,
          total: summary.expectedYears,
        })}
      </p>

      {!summary.isComplete && (
        <p className={styles.notice}>
          <Info size={18} aria-hidden="true" />
          {t('productionAnalysis.results.incomplete')}
        </p>
      )}
    </article>
  )
}
