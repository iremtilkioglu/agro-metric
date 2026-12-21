import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import {
  RotateCcw,
  GitCompareArrows,
  ChevronDown,
  ArrowDown,
} from 'lucide-react'
import { CropSelector } from '../../../components/filters/CropSelector'
import type { useAnalysisFilters } from '../../../hooks/useAnalysisFilters'
import styles from './ExplorerFilters.module.css'

interface ExplorerFiltersProps {
  analysis: ReturnType<typeof useAnalysisFilters>
  comparisonProvince: string | null
  comparisonOpen: boolean
  onComparisonToggle: () => void
  onComparisonStart: () => void
  onComparisonReset: () => void
  onComparisonChange: (province: string | null) => void
}

export function ExplorerFilters({
  analysis,
  comparisonProvince,
  comparisonOpen,
  onComparisonToggle,
  onComparisonStart,
  onComparisonReset,
  onComparisonChange,
}: ExplorerFiltersProps) {
  const { t } = useTranslation()
  const id = useId()
  const filters = analysis.filters

  if (!filters) return null

  return (
    <section
      className={styles.panel}
      aria-labelledby={`${id}-heading`}
    >
      <div className={styles.header}>
        <h2 id={`${id}-heading`}>
          {t('mapExplorer.filtersTitle')}
        </h2>

        <button
          type="button"
          className={styles.reset}
          onClick={() => {
            onComparisonReset()
            analysis.resetFilters()
          }}
        >
          <RotateCcw size={16} aria-hidden="true" />
          {t('mapExplorer.reset')}
        </button>
      </div>

      <div className={styles.controls}>
        <div className={styles.field}>
          <label htmlFor={`${id}-category`}>
            {t('mapExplorer.category')}
          </label>

          <select
            id={`${id}-category`}
            value={filters.category ?? ''}
            onChange={(event) =>
              analysis.setFilters({
                category: event.target.value,
              })
            }
          >
            {analysis.availableCategories.map((category) => (
              <option
                key={category.category_code}
                value={category.category_code}
              >
                {t(
                  `filters.shortCategories.${category.category_code}`,
                  { defaultValue: category.category_name },
                )}
              </option>
            ))}
          </select>
        </div>

        <CropSelector
          crops={analysis.allCrops}
          category={filters.category}
          value={filters.crop}
          onChange={(crop) =>
            analysis.setFilters({
              category: crop.category_code,
              crop: crop.crop_code,
            })
          }
        />

        <div className={styles.field}>
          <label htmlFor={`${id}-year`}>
            {t('productionMap.year')}
          </label>

          <select
            id={`${id}-year`}
            value={filters.year ?? ''}
            onChange={(event) =>
              analysis.setFilters({
                year: Number(event.target.value),
              })
            }
          >
            {analysis.availableYears.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={`${id}-province`}>
            {t('productionMap.selectProvince')}
          </label>

          <select
            id={`${id}-province`}
            value={filters.province ?? ''}
            onChange={(event) =>
              {
                const province = event.target.value || null

                if (!province || province === comparisonProvince) {
                  onComparisonChange(null)
                }

                analysis.setFilters({ province })
              }
            }
          >
            <option value="">
              {t('productionMap.selectPlaceholder')}
            </option>

            {analysis.availableProvinces.map((province) => (
              <option
                key={province.province_code}
                value={province.province_code}
              >
                {province.province_name}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.comparison}>
          <button
            type="button"
            className={styles.comparisonToggle}
            aria-expanded={comparisonOpen}
            aria-controls={`${id}-comparison-panel`}
            onClick={onComparisonToggle}
          >
            <GitCompareArrows size={18} aria-hidden="true" />
            <span>{t('mapExplorer.comparison.toggle')}</span>
            <ChevronDown size={16} aria-hidden="true" />
          </button>

          <p className={styles.comparisonHint}>
            {t('mapExplorer.comparison.hint')}
          </p>

          <div
            id={`${id}-comparison-panel`}
            className={styles.comparisonPanel}
            hidden={!comparisonOpen}
          >
            {!filters.province && (
              <p className={styles.comparisonHint}>
                {t('mapExplorer.comparison.firstRequired')}
              </p>
            )}
            <div className={styles.field}>
              <label htmlFor={`${id}-comparison`}>
                {t('mapExplorer.comparison.select')}
              </label>

              <select
                id={`${id}-comparison`}
                value={comparisonProvince ?? ''}
                disabled={!filters.province}
                onChange={(event) =>
                  onComparisonChange(event.target.value || null)
                }
              >
                <option value="">
                  {t('mapExplorer.comparison.placeholder')}
                </option>

                {analysis.availableProvinces
                  .filter(
                    (province) =>
                      province.province_code !== filters.province,
                  )
                  .map((province) => (
                    <option
                      key={province.province_code}
                      value={province.province_code}
                    >
                      {province.province_name}
                    </option>
                  ))}
              </select>
            </div>

            <button
              type="button"
              className={styles.comparisonSubmit}
              disabled={!filters.province || !comparisonProvince}
              onClick={onComparisonStart}
            >
              {t('mapExplorer.comparison.submit')}
              <ArrowDown size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
