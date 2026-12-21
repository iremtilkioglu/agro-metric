import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Download, Search } from 'lucide-react'
import { AsyncState } from '../../../components/ui/AsyncState'
import { useExplorerProductionHistory } from '../../../hooks/useExplorerProductionHistory'
import type { useProductionAnalysisFilters } from '../../../hooks/useProductionAnalysisFilters'
import { createProductionMatrix } from '../../../lib/analytics/production-matrix'
import {
  createProductionColorScale,
  getProvinceProductionColor,
  STATUS_COLORS,
} from '../../../lib/spatial/production-color-scale'
import { exportProductionCsv } from '../../../lib/export/production-csv'
import styles from './ProductionHeatmap.module.css'

type SortMode = 'name' | 'production' | 'coverage'

interface Props {
  analysis: ReturnType<typeof useProductionAnalysisFilters>
}

function normalizeSearch(value: string) {
  return value
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/ı/g, 'i')
    .trim()
}

function textColor(background: string) {
  return background === '#174C38' || background === '#528563'
    ? '#FFFFFF'
    : '#202D29'
}

export function ProductionHeatmap({ analysis }: Props) {
  const { t, i18n } = useTranslation()
  const { filters, period, availableYears, availableProvinces } =
    analysis

  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortMode>('name')

  const years = useMemo(
    () => [...availableYears]
      .filter(
        (year) =>
          period.yearStart !== null &&
          period.yearEnd !== null &&
          year >= period.yearStart &&
          year <= period.yearEnd,
      )
      .sort((a, b) => a - b),
    [availableYears, period.yearStart, period.yearEnd],
  )

  const history = useExplorerProductionHistory(
    filters?.crop ?? null,
    years,
  )

  const scale = useMemo(
    () => createProductionColorScale(history.production),
    [history.production],
  )

  const matrix = useMemo(
    () => history.isComplete
      ? createProductionMatrix(
          availableProvinces,
          years,
          history.annualResults,
        )
      : [],
    [
      availableProvinces,
      years,
      history.annualResults,
      history.isComplete,
    ],
  )

  const rows = useMemo(() => {
    const query = normalizeSearch(search)
    const collator = new Intl.Collator(i18n.language)

    return matrix
      .filter((row) =>
        normalizeSearch(row.provinceName).includes(query) ||
        row.provinceCode.includes(query),
      )
      .sort((a, b) => {
        const byName = collator.compare(
          a.provinceName,
          b.provinceName,
        )

        if (sort === 'production') {
          return (
            (b.reportedTotal ?? -1) -
            (a.reportedTotal ?? -1)
          ) || byName
        }

        if (sort === 'coverage') {
          return b.numericYears - a.numericYears || byName
        }

        return byName
      })
  }, [matrix, search, sort, i18n.language])

  const number = new Intl.NumberFormat(i18n.language, {
    maximumFractionDigits: 2,
  })

  const cropName = history.annualResults[0]?.crop_name

  const statusLabel = (status: string) =>
    t(`productionAnalysis.heatmap.status.${status}`)

  return (
    <section className={styles.panel}>
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>
            {t('productionAnalysis.heatmap.scope')}
          </span>

          <h2>{t('productionAnalysis.heatmap.title')}</h2>

          <p>{t('productionAnalysis.heatmap.description')}</p>
        </div>

        <button
          type="button"
          className={styles.export}
          disabled={!history.isComplete || rows.length === 0}
          onClick={() =>
            exportProductionCsv(
              `agro-metric-matrix-${filters?.crop}-${period.yearStart}-${period.yearEnd}`,
              history.annualResults,
              rows.map((row) => row.provinceCode),
            )
          }
        >
          <Download size={18} aria-hidden="true" />
          {t('productionAnalysis.heatmap.export')}
        </button>
      </header>

      {history.isError ? (
        <AsyncState state="error" onRetry={history.retry} />
      ) : history.isPending ? (
        <AsyncState state="loading" />
      ) : !history.isComplete ? (
        <AsyncState state="empty" />
      ) : (
        <>
          <p className={styles.context}>
            {cropName} · {period.yearStart}–{period.yearEnd}
            {' · '}
            {t('productionAnalysis.heatmap.tonnes')}
          </p>

          <div className={styles.toolbar}>
            <label className={styles.search}>
              <Search size={18} aria-hidden="true" />
              <input
                type="search"
                name="provinceSearch"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('productionAnalysis.heatmap.search')}
                aria-label={t('productionAnalysis.heatmap.search')}
              />
            </label>

            <select
              className={styles.sort}
              name="provinceSort"
              value={sort}
              onChange={(event) =>
                setSort(event.target.value as SortMode)
              }
              aria-label={t('productionAnalysis.heatmap.sortLabel')}
            >
              <option value="name">
                {t('productionAnalysis.heatmap.sort.name')}
              </option>
              <option value="production">
                {t('productionAnalysis.heatmap.sort.production')}
              </option>
              <option value="coverage">
                {t('productionAnalysis.heatmap.sort.coverage')}
              </option>
            </select>

            <span className={styles.count} role="status">
              {t('productionAnalysis.heatmap.count', {
                visible: rows.length,
                total: matrix.length,
              })}
            </span>
          </div>

          <div className={styles.legend}>
            {scale.map((item) => (
              <div key={item.max} className={styles.legendItem}>
                <span
                  className={styles.swatch}
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                <span>
                  {number.format(item.min)}
                  {item.min !== item.max
                    ? `–${number.format(item.max)}`
                    : ''}
                </span>
              </div>
            ))}

            {Object.entries(STATUS_COLORS).map(
              ([status, color]) => (
                <div key={status} className={styles.legendItem}>
                  <span
                    className={styles.swatch}
                    style={{ backgroundColor: color }}
                    aria-hidden="true"
                  />
                  <span>{statusLabel(status)}</span>
                </div>
              ),
            )}
          </div>

          {rows.length === 0 ? (
            <p className={styles.note} role="status">
              {t('productionAnalysis.heatmap.noResults')}
            </p>
          ) : (
            <div
              className={styles.tableScroll}
              role="region"
              aria-label={t('productionAnalysis.heatmap.title')}
              tabIndex={0}
            >
              <table className={styles.table}>
                <caption className={styles.srOnly}>
                  {t('productionAnalysis.heatmap.title')}
                  {' · '}{cropName}
                </caption>

                <thead>
                  <tr>
                    <th scope="col">
                      {t('productionAnalysis.heatmap.province')}
                    </th>

                    {years.map((year) => (
                      <th key={year} scope="col">{year}</th>
                    ))}

                    <th scope="col">
                      {t('productionAnalysis.heatmap.total')}
                    </th>

                    <th scope="col">
                      {t('productionAnalysis.heatmap.coverage')}
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {rows.map((row) => (
                    <tr key={row.provinceCode}>
                      <th scope="row">
                        <span className={styles.code}>
                          {row.provinceCode}
                        </span>
                        {row.provinceName}
                      </th>

                      {row.cells.map(({ year, production }) => {
                        const status =
                          production?.value_status ?? 'ABSENT'

                        const value =
                          production?.production_tonnes ?? null

                        const background =
                          getProvinceProductionColor(
                            production,
                            scale,
                          )

                        const display =
                          status === 'MISSING'
                            ? '—'
                            : status === 'ABSENT'
                              ? '···'
                              : value === null
                                ? '—'
                                : number.format(value)

                        const label = [
                          row.provinceName,
                          year,
                          value === null
                            ? statusLabel(status)
                            : `${number.format(value)} ${t('productionAnalysis.heatmap.tonnes')}`,
                          statusLabel(status),
                        ].join(' · ')

                        return (
                          <td key={year}>
                            <span
                              className={styles.cell}
                              data-status={status}
                              style={{
                                backgroundColor: background,
                                color: textColor(background),
                              }}
                              title={label}
                            >
                              <span aria-hidden="true">{display}</span>
                              <span className={styles.srOnly}>
                                {label}
                              </span>
                            </span>
                          </td>
                        )
                      })}

                      <td className={styles.total}>
                        {row.reportedTotal === null
                          ? '—'
                          : number.format(row.reportedTotal)}
                        {!row.isComplete &&
                          row.reportedTotal !== null && (
                            <sup
                              title={t('productionAnalysis.heatmap.partial')}
                            >*</sup>
                          )}
                      </td>

                      <td className={styles.coverage}>
                        {row.numericYears}/{row.expectedYears}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className={styles.note}>
            {t('productionAnalysis.heatmap.scaleNote')}
          </p>

          <p className={styles.note}>
            {t('productionAnalysis.heatmap.totalNote')}
          </p>
        </>
      )}
    </section>
  )
}
