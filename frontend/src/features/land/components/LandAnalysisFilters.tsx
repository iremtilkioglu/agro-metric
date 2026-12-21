import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import {
  CalendarRange,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react'
import type { useLandAnalysisFilters } from '../../../hooks/useLandAnalysisFilters'
import type { LandUnit } from '../../../lib/analytics/land-period'
import styles from './LandAnalysisFilters.module.css'

interface Props {
  analysis: ReturnType<typeof useLandAnalysisFilters>
}

export function LandAnalysisFilters({
  analysis,
}: Props) {
  const { t } = useTranslation()
  const id = useId()

  const {
    filters,
    provinces,
    years,
    setFilters,
    resetFilters,
  } = analysis

  const {
    province,
    comparisonProvince,
    yearStart,
    yearEnd,
    unit,
  } = filters

  const periodLength = years.filter(
    (year) =>
      yearStart !== null &&
      yearEnd !== null &&
      year >= yearStart &&
      year <= yearEnd,
  ).length

  return (
    <section
      className={styles.panel}
      aria-labelledby={`${id}-title`}
    >
      <header className={styles.header}>
        <h2 id={`${id}-title`}>
          <SlidersHorizontal size={20} aria-hidden="true" />
          {t('landAnalysis.filters.title')}
        </h2>

        <button
          type="button"
          className={styles.reset}
          onClick={resetFilters}
        >
          <RotateCcw size={16} aria-hidden="true" />
          {t('landAnalysis.filters.reset')}
        </button>
      </header>

      <div className={styles.fields}>
        <div className={styles.field}>
          <label htmlFor={`${id}-province`}>
            {t('landAnalysis.filters.geography')}
          </label>

          <select
            id={`${id}-province`}
            value={province ?? ''}
            onChange={(event) =>
              setFilters({
                province: event.target.value || null,
              })
            }
          >
            <option value="">
              {t('landAnalysis.filters.national')}
            </option>

            {provinces.map((item) => (
              <option
                key={item.province_code}
                value={item.province_code}
              >
                {item.province_name}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={`${id}-comparison`}>
            {t('landAnalysis.filters.comparison')}
          </label>

          <select
            id={`${id}-comparison`}
            value={comparisonProvince ?? ''}
            onChange={(event) =>
              setFilters({
                comparisonProvince:
                  event.target.value || null,
              })
            }
          >
            <option value="">
              {t('landAnalysis.filters.noComparison')}
            </option>

            {provinces
              .filter((item) =>
                item.province_code !== province,
              )
              .map((item) => (
                <option
                  key={item.province_code}
                  value={item.province_code}
                >
                  {item.province_name}
                </option>
              ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={`${id}-start`}>
            {t('landAnalysis.filters.yearStart')}
          </label>

          <select
            id={`${id}-start`}
            value={yearStart ?? ''}
            onChange={(event) =>
              setFilters({
                yearStart: Number(event.target.value),
              })
            }
          >
            {years
              .filter((year) =>
                yearEnd === null || year <= yearEnd,
              )
              .map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={`${id}-end`}>
            {t('landAnalysis.filters.yearEnd')}
          </label>

          <select
            id={`${id}-end`}
            value={yearEnd ?? ''}
            onChange={(event) =>
              setFilters({
                yearEnd: Number(event.target.value),
              })
            }
          >
            {years
              .filter((year) =>
                yearStart === null || year >= yearStart,
              )
              .map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
          </select>
        </div>
      </div>

      <div className={styles.bottom}>
        <div
          className={styles.units}
          role="group"
          aria-label={t('landAnalysis.filters.unit')}
        >
          <span>{t('landAnalysis.filters.unit')}</span>

          <div className={styles.unitButtons}>
            {(['ha', 'da'] as const).map(
              (item: LandUnit) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={unit === item}
                  onClick={() =>
                    setFilters({ unit: item })
                  }
                >
                  {t(`landAnalysis.units.${item}`)}
                </button>
              ),
            )}
          </div>
        </div>

        <p
          className={styles.periodNote}
          aria-live="polite"
        >
          <CalendarRange size={18} aria-hidden="true" />
          {t('landAnalysis.filters.periodNote', {
            start: yearStart,
            end: yearEnd,
            count: periodLength,
          })}
        </p>
      </div>
    </section>
  )
}
