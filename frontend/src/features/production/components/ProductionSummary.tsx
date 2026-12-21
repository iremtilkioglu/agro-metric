import { useId } from 'react'
import { Info } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { ApiResponse } from '../../../lib/api/client'
import styles from './ProductionSummary.module.css'

interface ProductionSummaryProps {
  data: ApiResponse<'/api/v1/analytics/production-map'>
}

export function ProductionSummary({
  data,
}: ProductionSummaryProps) {
  const { t, i18n } = useTranslation()
  const id = useId()

  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-US'

  const number = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
  })

  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 2,
  })

  const missingCount =
    data.missing_count + data.absent_count

  const metrics = [
    {
      key: 'production',
      value:
        data.reported_production_tonnes != null
          ? number.format(data.reported_production_tonnes)
          : '—',
      description: t('productionSummary.tonnes'),
    },
    {
      key: 'provinces',
      value:
        number.format(data.provinces_with_numeric_data) +
        ' / ' +
        number.format(data.expected_province_count),
      description: t('productionSummary.provinceUnit'),
    },
    {
      key: 'coverage',
      value:
        data.coverage_percentage != null
          ? percent.format(data.coverage_percentage / 100)
          : '—',
      description: t('productionSummary.coverageDescription'),
    },
  ]

  return (
    <section
      className={styles.panel}
      aria-labelledby={`${id}-title`}
    >
      <header className={styles.header}>
        <h2 id={`${id}-title`}>
          {t('productionSummary.title', {
            crop: data.crop_name,
          })}
        </h2>

        <p>
          {t('productionSummary.context', {
            year: data.year,
          })}
        </p>
      </header>

      <dl className={styles.metrics}>
        {metrics.map((metric) => (
          <div
            key={metric.key}
            className={styles.metric}
          >
            <dt>
              {t(`productionSummary.metrics.${metric.key}`)}
            </dt>

            <dd className={styles.value}>
              {metric.value}
            </dd>

            <dd className={styles.description}>
              {metric.description}
            </dd>
          </div>
        ))}
      </dl>

      {!data.is_complete_coverage && (
        <div className={styles.notice}>
          <Info size={18} aria-hidden="true" />
          <p>
            {t('productionSummary.partialCoverage', {
              count: missingCount,
            })}
          </p>
        </div>
      )}
    </section>
  )
}
