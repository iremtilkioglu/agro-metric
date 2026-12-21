import { lazy, Suspense, useId, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { CropSelector } from '../../../components/filters/CropSelector'
import type { CropResponse } from '../../../types/api.generated'
import { SectionLabel } from '../../../components/ui/SectionLabel'
import { AsyncState } from '../../../components/ui/AsyncState'
import type { ApiResponse } from '../../../lib/api/client'
import { provinceGeometriesQueryOptions } from '../../../lib/api/queries'
import { toProvinceGeoJSON } from '../../../lib/spatial/province-geometry'
import { indexProvinceProduction } from '../../../lib/spatial/province-production'
import {
  createProductionColorScale,
  STATUS_COLORS,
  SELECTED_PROVINCE_COLOR,
} from '../../../lib/spatial/production-color-scale'
import styles from './ProductionMapPanel.module.css'

const ProvinceMap = lazy(
  () => import('../../../components/maps/ProvinceMap'),
)

interface ProductionMapPanelProps {
  data: ApiResponse<'/api/v1/analytics/production-map'>
  crops: readonly CropResponse[]
  onCropChange: (crop: CropResponse) => void
  years: readonly number[]
  onYearChange: (year: number) => void
  selectedProvince: string | null
  onProvinceSelect: (code: string | null) => void
}

export function ProductionMapPanel({
  data,
  crops,
  onCropChange,
  years,
  onYearChange,
  selectedProvince,
  onProvinceSelect,
}: ProductionMapPanelProps) {
  const { t, i18n } = useTranslation()
  const id = useId()
  const query = useQuery(provinceGeometriesQueryOptions())

  const geometry = useMemo(
    () => query.data ? toProvinceGeoJSON(query.data) : null,
    [query.data],
  )

  const scale = useMemo(
    () => createProductionColorScale(data.data),
    [data.data],
  )

  const byCode = useMemo(
    () => indexProvinceProduction(data.data),
    [data.data],
  )

  const locale = i18n.language === 'en' ? 'en-US' : 'tr-TR'

  const number = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 6,
  })

  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 2,
  })

  const provinces = useMemo(
    () => [...data.data].sort((a, b) =>
      a.province_name.localeCompare(b.province_name, locale),
    ),
    [data.data, locale],
  )

  const selected = selectedProvince
    ? byCode.get(selectedProvince)
    : undefined

  return (
    <section
      className={styles.panel}
      aria-labelledby={`${id}-heading`}
    >
      <header className={styles.header}>
        <div className={styles.heading}>
          <SectionLabel>
            {t('productionMap.eyebrow')}
          </SectionLabel>

          <h2 id={`${id}-heading`}>
            {t('productionMap.title')}
          </h2>
        </div>

        <p className={styles.intro}>
          {t('productionMap.description')}
        </p>
      </header>

      <div className={styles.surface}>
        <div className={styles.toolbar}>
          <p className={styles.context}>
            {t('productionMap.context', {
              crop: data.crop_name,
              year: data.year,
            })}
          </p>


        </div>

      <div className={styles.layout}>
        <div className={styles.mapColumn}>
          {geometry ? (
            <Suspense fallback={<AsyncState state="loading" />}>
              <ProvinceMap
                geometry={geometry}
                production={data.data}
                selectedProvince={selectedProvince}
                onProvinceSelect={onProvinceSelect}
                ariaLabel={t('productionMap.title')}
                errorMessage={t('productionMap.webglError')}
                attribution="© OpenStreetMap contributors"
              />
            </Suspense>
          ) : query.isPending ? (
            <AsyncState state="loading" />
          ) : query.isError ? (
            <AsyncState
              state="error"
              onRetry={() => void query.refetch()}
            />
          ) : (
            <AsyncState state="empty" />
          )}

          <div className={styles.legend}>
            <h3>{t('productionMap.legend')}</h3>

            <ul className={styles.legendItems}>
              {scale.map((item) => (
                <li key={item.max}>
                  <span
                    className={styles.swatch}
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  <span>
                    {item.min === item.max
                      ? number.format(item.min)
                      : number.format(item.min) +
                        ' – ' +
                        number.format(item.max)}
                  </span>
                </li>
              ))}

              {Object.entries(STATUS_COLORS).map(
                ([status, color]) => (
                  <li key={status}>
                    <span
                      className={styles.swatch}
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                    {t('productionMap.status.' + status)}
                  </li>
                ),
              )}
              <li>
                <span
                  className={styles.swatch}
                  style={{
                    backgroundColor: SELECTED_PROVINCE_COLOR,
                  }}
                  aria-hidden="true"
                />
                {t('productionMap.selectedProvince')}
              </li>
            </ul>

            <p>{t('productionMap.classification')}</p>
          </div>
        </div>

        <aside className={styles.details}>
          <h3>{t('productionMap.filtersTitle')}</h3>

          <CropSelector
            crops={crops}
            category={null}
            value={data.crop_code}
            onChange={onCropChange}
          />

          <div className={styles.yearControl}>
            <label htmlFor={`${id}-year`}>
              {t('productionMap.year')}
            </label>

            <select
              id={`${id}-year`}
              value={data.year}
              onChange={(event) =>
                onYearChange(Number(event.target.value))
              }
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          <label htmlFor={`${id}-province`}>
            {t('productionMap.selectProvince')}
          </label>

          <select
            id={`${id}-province`}
            value={selectedProvince ?? ''}
            onChange={(event) =>
              onProvinceSelect(event.target.value || null)
            }
          >
            <option value="">
              {t('productionMap.selectPlaceholder')}
            </option>

            {provinces.map((province) => (
              <option
                key={province.province_code}
                value={province.province_code}
              >
                {province.province_name}
              </option>
            ))}
          </select>

          <div aria-live="polite">
            {selected ? (
              <>
                <h3 className={styles.provinceName}>
                  {selected.province_name}
                </h3>

                <dl className={styles.metrics}>
                  <div>
                    <dt>{t('productionMap.production')}</dt>
                    <dd>
                      {selected.production_tonnes == null
                        ? '—'
                        : number.format(selected.production_tonnes) +
                          ' ' + t('productionMap.tonnes')}
                    </dd>
                  </div>

                  <div>
                    <dt>{t('productionMap.share')}</dt>
                    <dd>
                      {selected.production_share_pct == null
                        ? '—'
                        : percent.format(
                            selected.production_share_pct / 100,
                          )}
                    </dd>
                  </div>

                  <div>
                    <dt>{t('productionMap.rank')}</dt>
                    <dd>{selected.rank ?? '—'}</dd>
                  </div>

                  <div>
                    <dt>{t('productionMap.dataStatus')}</dt>
                    <dd>
                      {t(
                        'productionMap.status.' +
                        selected.value_status,
                      )}
                    </dd>
                  </div>
                </dl>
              </>
            ) : (
              <p className={styles.hint}>
                {t('productionMap.selectHint')}
              </p>
            )}
          </div>
        </aside>
      </div>
      </div>
    </section>
  )
}
