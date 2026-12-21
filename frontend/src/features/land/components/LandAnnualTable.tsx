import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Download } from 'lucide-react'
import type { LandTrendResponse } from '../../../types/api.generated'
import {
  getLandValue,
  type LandUnit,
} from '../../../lib/analytics/land-period'
import { exportLandCsv } from '../../../lib/export/land-csv'
import styles from './LandAnalysisResults.module.css'

interface Props {
  primary: LandTrendResponse
  comparison?: LandTrendResponse
  unit: LandUnit
}

export function LandAnnualTable({
  primary,
  comparison,
  unit,
}: Props) {
  const { t, i18n } = useTranslation()
  const id = useId()

  const trends = comparison
    ? [primary, comparison]
    : [primary]

  const number = new Intl.NumberFormat(i18n.language, {
    maximumFractionDigits: 2,
  })

  const percent = new Intl.NumberFormat(i18n.language, {
    style: 'percent',
    maximumFractionDigits: 2,
    signDisplay: 'exceptZero',
  })

  const formatChange = (value: number | null) =>
    value === null
      ? '—'
      : percent.format(value / 100)

  const hasData = trends.some(
    (trend) => trend.data.length > 0,
  )

  return (
    <section
      className={styles.tablePanel}
      aria-labelledby={`${id}-title`}
    >
      <header className={styles.chartHeader}>
        <div>
          <h2 id={`${id}-title`}>
            {t('landAnalysis.table.title')}
          </h2>
          <p>{t('landAnalysis.table.description')}</p>
        </div>

        <button
          type="button"
          className={styles.export}
          disabled={!hasData}
          onClick={() =>
            exportLandCsv(
              [
                'agro-metric-land',
                primary.province_code ?? 'national',
                comparison?.province_code,
                primary.year_start,
                primary.year_end,
              ].filter(Boolean).join('-'),
              trends,
            )
          }
        >
          <Download size={18} aria-hidden="true" />
          {t('landAnalysis.table.export')}
        </button>
      </header>

      {trends.map((trend, index) => {
        const name = trend.province_name ??
          t('landAnalysis.filters.national')

        const points = [...trend.data].sort(
          (a, b) => a.year - b.year,
        )

        return (
          <div
            key={trend.province_code ?? 'national'}
            className={styles.tableGroup}
          >
            <h3 data-comparison={index > 0}>
              {name}
            </h3>

            <div
              className={styles.tableScroll}
              role="region"
              aria-label={name}
              tabIndex={0}
            >
              <table className={styles.table}>
                <caption className={styles.srOnly}>
                  {name} · {trend.year_start}–{trend.year_end}
                </caption>

                <thead>
                  <tr>
                    <th scope="col">
                      {t('landAnalysis.table.year')}
                    </th>
                    <th scope="col">
                      {t('landAnalysis.table.area')} ({unit})
                    </th>
                    <th scope="col">
                      {t('landAnalysis.table.change')}
                    </th>
                    <th scope="col">
                      {t('landAnalysis.table.coverage')}
                    </th>
                    <th scope="col">
                      {t('landAnalysis.table.status')}
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {points.map((point) => {
                    const value = getLandValue(point, unit)
                    const change = point.annual_change_pct

                    return (
                      <tr key={point.year}>
                        <th scope="row">{point.year}</th>

                        <td>
                          {value === null
                            ? '—'
                            : number.format(value)}
                        </td>

                        <td
                          data-direction={
                            change === null
                              ? 'neutral'
                              : change > 0
                                ? 'positive'
                                : change < 0
                                  ? 'negative'
                                  : 'neutral'
                          }
                        >
                          {formatChange(change)}
                        </td>

                        <td>
                          {point.provinces_with_numeric_data}
                          /
                          {point.expected_province_count}
                        </td>

                        <td>
                          <span
                            className={styles.status}
                            data-complete={
                              point.is_complete_coverage
                            }
                          >
                            {point.is_complete_coverage
                              ? t('landAnalysis.table.complete')
                              : t('landAnalysis.table.incomplete')}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      })}

      <p className={styles.note}>
        {t('landAnalysis.table.note')}
      </p>
    </section>
  )
}
