import {
  MapPinned,
  Sprout,
  Database,
  CalendarRange,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { ApiResponse } from '../../../lib/api/client'
import styles from './OverviewMetrics.module.css'

interface OverviewMetricsProps {
  data: ApiResponse<'/api/v1/analytics/overview'>
}

export function OverviewMetrics({ data }: OverviewMetricsProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-US'
  const format = new Intl.NumberFormat(locale)

  const yearStart = data.year_start
  const yearEnd = data.year_end

  const period =
    yearStart != null && yearEnd != null
      ? { start: yearStart, end: yearEnd }
      : null

  const metrics = [
    {
      key: 'provinces',
      icon: MapPinned,
      value: format.format(data.province_count),
      description: t('overview.metrics.provincesDescription'),
    },
    {
      key: 'crops',
      icon: Sprout,
      value: format.format(data.crop_count),
      description: t('overview.metrics.cropsDescription', {
        count: data.category_count,
      }),
    },
    {
      key: 'observations',
      icon: Database,
      value: format.format(data.total_observations),
      description: t('overview.metrics.observationsDescription', {
        count: data.indicator_count,
      }),
    },
    {
      key: 'period',
      icon: CalendarRange,
      value: period
        ? `${period.start}–${period.end}`
        : '—',
      description: period
        ? t('overview.metrics.periodDescription', {
            count: period.end - period.start + 1,
          })
        : t('overview.metrics.periodUnavailable'),
    },
  ]

  return (
    <section
      className={styles.metrics}
      aria-label={t('overview.metrics.title')}
    >
      {metrics.map(({ key, icon: Icon, value, description }) => (
        <article
          className={styles.metricCard}
          data-metric={key}
          key={key}
        >
          <div className={styles.metricHeader}>
            <h3>{t(`overview.metrics.${key}`)}</h3>
            <span className={styles.metricIcon}>
              <Icon size={20} aria-hidden="true" />
            </span>
          </div>

          <p className={styles.metricValue}>{value}</p>
          <p className={styles.metricDescription}>{description}</p>

          <span
            className={styles.metricAccent}
            aria-hidden="true"
          />
        </article>
      ))}
    </section>
  )
}
