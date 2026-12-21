import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { ApiResponse } from '../../../lib/api/client'
import styles from './CoverageSummary.module.css'

interface CoverageSummaryProps {
  data: ApiResponse<'/api/v1/analytics/overview'>
}

export function CoverageSummary({ data }: CoverageSummaryProps) {
  const { t, i18n } = useTranslation()
  const headingId = useId()
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-US'

  const format = new Intl.NumberFormat(locale)
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 2,
  })

  const segments = [
    {
      key: 'reported',
      count: data.reported_observations,
      className: styles.reported,
    },
    {
      key: 'zero',
      count: data.zero_observations,
      className: styles.zero,
    },
    {
      key: 'missing',
      count: data.missing_observations,
      className: styles.missing,
    },
  ]

  const ratio = (count: number) =>
    data.total_observations > 0
      ? count / data.total_observations
      : 0

  return (
    <section
      className={styles.coveragePanel}
      aria-labelledby={headingId}
    >
      <div className={styles.coverageHeader}>
        <div>
          <h2 id={headingId}>{t('overview.coverage.title')}</h2>
          <p className={styles.muted}>
            {t('overview.coverage.description')}
          </p>
        </div>

        <p className={styles.coverageValue}>
          {data.coverage_percentage != null
            ? percent.format(data.coverage_percentage / 100)
            : '—'}
        </p>
      </div>

      <div className={styles.coverageBar} aria-hidden="true">
        {segments.map((segment) => (
          <div
            key={segment.key}
            className={segment.className}
            style={{ width: percentForWidth(ratio(segment.count)) }}
          />
        ))}
      </div>

      <ul className={styles.coverageLegend}>
        {segments.map((segment) => (
          <li key={segment.key}>
            <span
              className={`${styles.legendDot} ${segment.className}`}
              aria-hidden="true"
            />
            <div>
              <span className={styles.muted}>
                {t(`overview.coverage.${segment.key}`)}
              </span>
              <strong className={styles.legendValue}>
                {format.format(segment.count)}
              </strong>
              <span className={styles.muted}>
                {data.total_observations > 0
                  ? percent.format(ratio(segment.count))
                  : '—'}
              </span>
            </div>
          </li>
        ))}
      </ul>

      <p className={styles.coverageNote}>
        {t('overview.coverage.note', {
          count: format.format(data.valid_numeric_observations),
        })}
      </p>
    </section>
  )
}

function percentForWidth(ratio: number): string {
  return `${Math.min(100, Math.max(0, ratio * 100))}%`
}
