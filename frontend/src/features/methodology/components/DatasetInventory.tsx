import { useTranslation } from 'react-i18next'
import type { AnalyticsOverviewResponse } from '../../../types/api.generated'
import styles from './MethodologyReport.module.css'

interface Props {
  data?: AnalyticsOverviewResponse
}

const datasets = [
  { key: 'cereals', files: 10, provider: 'TÜİK MEDAS' },
  { key: 'fruits', files: 10, provider: 'TÜİK MEDAS' },
  { key: 'vegetables', files: 2, provider: 'TÜİK MEDAS' },
  { key: 'land', files: 2, provider: 'TÜİK MEDAS' },
  { key: 'geometry', files: 1, provider: 'Rodosto / OSM' },
] as const

export function DatasetInventory({ data }: Props) {
  const { t, i18n } = useTranslation()
  const base = 'methodology.report.inventory'
  const format = new Intl.NumberFormat(i18n.language)

  const metrics = [
    { key: 'observations', value: data?.total_observations },
    { key: 'provinces', value: data?.province_count },
    { key: 'crops', value: data?.crop_count },
    { key: 'indicators', value: data?.indicator_count },
  ]

  return (
    <>
      <dl className={styles.inventoryMetrics}>
        {metrics.map(({ key, value }) => (
          <div key={key}>
            <dt>{t(`${base}.${key}`)}</dt>
            <dd>{value == null ? '—' : format.format(value)}</dd>
          </div>
        ))}
      </dl>

      <div
        className={styles.inventoryTableScroll}
        role="region"
        aria-label={t(`${base}.caption`)}
        tabIndex={0}
      >
        <table className={styles.inventoryTable}>
          <caption>{t(`${base}.caption`)}</caption>

          <thead>
            <tr>
              <th scope="col">{t(`${base}.dataset`)}</th>
              <th scope="col">{t(`${base}.provider`)}</th>
              <th scope="col">{t(`${base}.files`)}</th>
            </tr>
          </thead>

          <tbody>
            {datasets.map(({ key, files, provider }) => (
              <tr key={key}>
                <th scope="row">{t(`${base}.datasets.${key}`)}</th>
                <td>{provider}</td>
                <td>{format.format(files)}</td>
              </tr>
            ))}
          </tbody>

          <tfoot>
            <tr>
              <th scope="row" colSpan={2}>
                {t(`${base}.total`)}
              </th>
              <td>
                {format.format(
                  datasets.reduce((sum, item) => sum + item.files, 0),
                )}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  )
}
