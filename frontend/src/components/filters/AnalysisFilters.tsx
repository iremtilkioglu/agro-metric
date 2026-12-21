import { useId } from 'react'
import { RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type {
  AnalysisFilters as FilterValues,
} from '../../lib/filters/analysis-filters'
import type {
  CategoryResponse,
  CropResponse,
} from '../../types/api.generated'
import { CropSelector } from './CropSelector'
import styles from './AnalysisFilters.module.css'

interface AnalysisFiltersProps {
  filters: FilterValues
  categories: readonly CategoryResponse[]
  crops: readonly CropResponse[]
  years: readonly number[]
  onChange: (patch: Partial<FilterValues>) => void
  onReset: () => void
  disabled?: boolean
}

export function AnalysisFilters({
  filters,
  categories,
  crops,
  years,
  onChange,
  onReset,
  disabled = false,
}: AnalysisFiltersProps) {
  const { t } = useTranslation()
  const id = useId()

  return (
    <section
      className={styles.panel}
      aria-labelledby={`${id}-heading`}
    >
      <div className={styles.header}>
        <h3 id={`${id}-heading`}>
          {t('filters.title')}
        </h3>

        <button
          type="button"
          className={styles.resetButton}
          onClick={onReset}
          disabled={disabled}
        >
          <RotateCcw size={15} aria-hidden="true" />
          {t('filters.reset')}
        </button>
      </div>

      <fieldset
        className={styles.controls}
        disabled={disabled}
        aria-labelledby={`${id}-heading`}
      >
        <fieldset className={styles.categoryGroup}>
          <legend>{t('filters.category')}</legend>

          <div className={styles.categoryOptions}>
            {categories.map((category) => (
              <label
                key={category.category_code}
                className={styles.categoryOption}
              >
                <input
                  type="radio"
                  name={`${id}-category`}
                  value={category.category_code}
                  checked={
                    filters.category === category.category_code
                  }
                  onChange={() =>
                    onChange({
                      category: category.category_code,
                    })
                  }
                />
                <span>
                  {t(
                    `filters.shortCategories.${category.category_code}`,
                    { defaultValue: category.category_name },
                  )}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <CropSelector
          crops={crops}
          category={filters.category}
          value={filters.crop}
          disabled={disabled}
          onChange={(crop) =>
            onChange({
              category: crop.category_code,
              crop: crop.crop_code,
            })
          }
        />

        <div className={styles.field}>
          <label htmlFor={`${id}-year`}>
            {t('filters.year')}
          </label>

          <select
            id={`${id}-year`}
            value={filters.year ?? ''}
            disabled={years.length === 0}
            onChange={(event) =>
              onChange({
                year: event.target.value
                  ? Number(event.target.value)
                  : null,
              })
            }
          >
            {years.length === 0 && (
              <option value="">
                {t('filters.noOptions')}
              </option>
            )}

            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>
      </fieldset>
    </section>
  )
}
