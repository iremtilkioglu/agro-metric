import { useId, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  CalendarRange,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { CropSelector } from '../../../components/filters/CropSelector'
import type { useProductionAnalysisFilters } from '../../../hooks/useProductionAnalysisFilters'
import styles from './ProductionAnalysisFilters.module.css'

interface Props {
  analysis: ReturnType<typeof useProductionAnalysisFilters>
}

export function ProductionAnalysisFilters({
  analysis,
}: Props) {
  const { t } = useTranslation()
  const id = useId()

  const {
    filters,
    period,
    allCrops,
    availableYears,
    availableProvinces,
    setFilters,
    setPeriod,
    resetFilters,
  } = analysis

  const years = useMemo(
    () => [...availableYears].sort((a, b) => a - b),
    [availableYears],
  )

  const comparisonCrops = useMemo(
    () => allCrops.filter(
      (crop) => crop.crop_code !== filters?.crop,
    ),
    [allCrops, filters?.crop],
  )

  if (!filters) return null

  const { yearStart, yearEnd, comparisonCrop } = period

  const periodLength =
    yearStart !== null && yearEnd !== null
      ? years.filter(
          (year) => year >= yearStart && year <= yearEnd,
        ).length
      : 0

  return (
    <section
      className={styles.panel}
      aria-labelledby={`${id}-title`}
    >
      <header className={styles.header}>
        <h2 id={`${id}-title`}>
          <SlidersHorizontal size={20} aria-hidden="true" />
          {t('productionAnalysis.filters.title')}
        </h2>

        <button
          type="button"
          className={styles.action}
          onClick={resetFilters}
        >
          <RotateCcw size={16} aria-hidden="true" />
          {t('productionAnalysis.filters.reset')}
        </button>
      </header>

      <div className={styles.products}>
        <CropSelector
          label={t('productionAnalysis.filters.primaryCrop')}
          crops={allCrops}
          category={null}
          value={filters.crop}
          onChange={(crop) =>
            setFilters({
              crop: crop.crop_code,
              category: crop.category_code,
            })
          }
        />

        <div className={styles.comparison}>
          <CropSelector
            label={t('productionAnalysis.filters.comparisonCrop')}
            crops={comparisonCrops}
            category={null}
            value={comparisonCrop}
            onChange={(crop) =>
              setPeriod({
                comparisonCrop: crop.crop_code,
              })
            }
          />

          {comparisonCrop && (
            <button
              type="button"
              className={styles.clearComparison}
              aria-label={t('productionAnalysis.filters.removeComparison')}
              title={t('productionAnalysis.filters.removeComparison')}
              onClick={() =>
                setPeriod({ comparisonCrop: null })
              }
            >
              <X size={16} aria-hidden="true" />

            </button>
          )}
        </div>
      </div>

      <div className={styles.periodControls}>
        <div className={styles.field}>
          <label htmlFor={`${id}-province`}>
            {t('productionAnalysis.filters.geography')}
          </label>

          <select
            id={`${id}-province`}
            value={filters.province ?? ''}
            onChange={(event) =>
              setFilters({
                province: event.target.value || null,
              })
            }
          >
            <option value="">
              {t('productionAnalysis.filters.national')}
            </option>

            {availableProvinces.map((province) => (
              <option
                key={province.province_code}
                value={province.province_code}
              >
                {province.province_name}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={`${id}-start`}>
            {t('productionAnalysis.filters.yearStart')}
          </label>

          <select
            id={`${id}-start`}
            value={yearStart ?? ''}
            onChange={(event) =>
              setPeriod({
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
            {t('productionAnalysis.filters.yearEnd')}
          </label>

          <select
            id={`${id}-end`}
            value={yearEnd ?? ''}
            onChange={(event) =>
              setPeriod({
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

      <p className={styles.periodNote} aria-live="polite">
        <CalendarRange size={18} aria-hidden="true" />

        {t('productionAnalysis.filters.periodNote', {
          start: yearStart,
          end: yearEnd,
          count: periodLength,
        })}
      </p>
    </section>
  )
}
