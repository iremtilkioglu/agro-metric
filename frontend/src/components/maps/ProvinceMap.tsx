import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import type { ProvinceGeoJSON } from '../../lib/spatial/province-geometry'
import type { ProvinceProduction } from '../../lib/spatial/province-production'
import {
  SELECTED_PROVINCE_COLOR,
  createProductionColorScale,
  getProvinceProductionColor,
} from '../../lib/spatial/production-color-scale'
import 'maplibre-gl/dist/maplibre-gl.css'
import styles from './ProvinceMap.module.css'

maplibregl.setWorkerUrl(workerUrl)

const SOURCE_ID = 'provinces'
const FILL_LAYER_ID = 'province-fill'
const BORDER_LAYER_ID = 'province-border'
const SELECTION_LAYER_ID = 'province-selection'

const TURKEY_BOUNDS: maplibregl.LngLatBoundsLike = [
  [25.5, 35.5],
  [45.0, 42.5],
]

interface ProvinceMapProps {
  geometry: ProvinceGeoJSON
  production: readonly ProvinceProduction[]
  selectedProvince: string | null
  onProvinceSelect: (code: string) => void
  ariaLabel: string
  errorMessage: string
  attribution: string
}

export default function ProvinceMap({
  geometry,
  production,
  selectedProvince,
  onProvinceSelect,
  ariaLabel,
  errorMessage,
  attribution,
}: ProvinceMapProps) {
  const { t, i18n } = useTranslation()

  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const selectRef = useRef(onProvinceSelect)
  const popupRef = useRef<maplibregl.Popup | null>(null)

  const hoverDataRef = useRef({
    production,
    locale: i18n.language,
    t,
  })

  useEffect(() => {
    hoverDataRef.current = {
      production,
      locale: i18n.language,
      t,
    }

    popupRef.current?.remove()
  }, [production, i18n.language, t])

  const [loadedMap, setLoadedMap] =
    useState<maplibregl.Map | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    selectRef.current = onProvinceSelect
  }, [onProvinceSelect])

  useEffect(() => {
    const container = containerRef.current

    if (!container) return

    let map: maplibregl.Map

    try {
      map = new maplibregl.Map({
        container,
        style: {
          version: 8,
          sources: {},
          layers: [
            {
              id: 'background',
              type: 'background',
              paint: {
                'background-color': '#E9EEE7',
              },
            },
          ],
        },
        bounds: TURKEY_BOUNDS,
        fitBoundsOptions: {
          padding: 24,
          duration: 0,
        },
        minZoom: 3,
        maxZoom: 10,
        renderWorldCopies: false,
        dragRotate: false,
        pitchWithRotate: false,
        scrollZoom: false,
        attributionControl: false,
      })
    } catch {
      const frame = requestAnimationFrame(() => {
        setFailed(true)
      })

      return () => cancelAnimationFrame(frame)
    }

    mapRef.current = map

    const popup = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 14,
      maxWidth: '240px',
      className: styles.hoverPopup,
    })

    popupRef.current = popup

    let hoveredCode: string | null = null

    function clearHover() {
      if (hoveredCode && map.getSource(SOURCE_ID)) {
        map.setFeatureState(
          { source: SOURCE_ID, id: hoveredCode },
          { hovered: false },
        )
      }

      hoveredCode = null
      popup.remove()
      map.getCanvas().style.cursor = ''
    }

    map.touchZoomRotate.disableRotation()

    map.addControl(
      new maplibregl.NavigationControl({
        showCompass: false,
      }),
      'top-right',
    )

    map.on('load', () => {
      map.addSource(SOURCE_ID, {
        type: 'geojson',
        data: geometry,
      })

      map.addLayer({
        id: FILL_LAYER_ID,
        type: 'fill',
        source: SOURCE_ID,
        paint: {
          'fill-color': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            SELECTED_PROVINCE_COLOR,
            [
              'coalesce',
              ['feature-state', 'color'],
              '#D8DCDE',
            ],
          ],
          'fill-opacity': 1,
        },
      })

      map.addLayer({
        id: BORDER_LAYER_ID,
        type: 'line',
        source: SOURCE_ID,
        paint: {
          'line-color': '#FAF9F4',
          'line-width': 0.8,
        },
      })

      map.addLayer({
        id: SELECTION_LAYER_ID,
        type: 'line',
        source: SOURCE_ID,
        paint: {
          'line-color': '#202D29',
          'line-width': [
            'case',
            ['boolean', ['feature-state', 'hovered'], false],
            1.8,
            0,
          ],
        },
      })

      map.on('click', FILL_LAYER_ID, (event) => {
        const code =
          event.features?.[0]?.properties?.province_code

        if (typeof code === 'string') {
          selectRef.current(code)
        }
      })

      map.on('mousemove', FILL_LAYER_ID, (event) => {
        if (!window.matchMedia('(hover: hover)').matches) {
          return
        }

        const feature = event.features?.[0]
        const code = feature?.properties?.province_code
        const name = feature?.properties?.province_name

        if (
          typeof code !== 'string' ||
          typeof name !== 'string'
        ) {
          clearHover()
          return
        }

        map.getCanvas().style.cursor = 'pointer'

        if (hoveredCode !== code || !popup.isOpen()) {
          clearHover()

          hoveredCode = code

          map.setFeatureState(
            { source: SOURCE_ID, id: code },
            { hovered: true },
          )

          const current = hoverDataRef.current

          const province = current.production.find(
            (item) => item.province_code === code,
          )

          const number = new Intl.NumberFormat(
            current.locale === 'en' ? 'en-US' : 'tr-TR',
            { maximumFractionDigits: 6 },
          )

          const content = document.createElement('div')
          content.className = styles.popupContent

          const heading = document.createElement('strong')
          heading.textContent = name

          const value = document.createElement('span')
          value.className = styles.popupValue

          value.textContent =
            province?.production_tonnes != null
              ? number.format(province.production_tonnes) +
                ' ' + current.t('productionMap.tonnes')
              : '—'

          const status = document.createElement('span')
          status.className = styles.popupStatus

          status.textContent = current.t(
            'productionMap.status.' +
            (province?.value_status ?? 'ABSENT'),
          )

          content.append(heading, value, status)

          popup
            .setDOMContent(content)
            .setLngLat(event.lngLat)
            .addTo(map)
        }

        map.getCanvas().style.cursor = 'pointer'
        popup.setLngLat(event.lngLat)
      })

      map.on('mouseleave', FILL_LAYER_ID, clearHover)
      map.on('dragstart', clearHover)
      map.on('zoomstart', clearHover)

      setFailed(false)
      setLoadedMap(map)
    })

    const observer = new ResizeObserver(() => {
      map.resize()
    })

    observer.observe(container)

    return () => {
      observer.disconnect()
      popup.remove()
      popupRef.current = null
      map.remove()
      mapRef.current = null
    }
  }, [geometry])

  useEffect(() => {
    const map = mapRef.current

    if (!map || loadedMap !== map || !map.getSource(SOURCE_ID)) {
      return
    }

    const scale = createProductionColorScale(production)

    const byCode = new Map(
      production.map((province) => [
        province.province_code,
        province,
      ]),
    )

    for (const feature of geometry.features) {
      const code = feature.properties.province_code

      map.setFeatureState(
        { source: SOURCE_ID, id: code },
        {
          color: getProvinceProductionColor(
            byCode.get(code),
            scale,
          ),
        },
      )
    }
  }, [geometry, production, loadedMap])

  useEffect(() => {
    const map = mapRef.current

    if (!map || loadedMap !== map || !map.getSource(SOURCE_ID)) {
      return
    }

    for (const feature of geometry.features) {
      const code = feature.properties.province_code

      map.setFeatureState(
        { source: SOURCE_ID, id: code },
        {
          selected: code === selectedProvince,
        },
      )
    }
  }, [geometry, selectedProvince, loadedMap])

  return (
    <div className={styles.wrapper}>
      <div
        ref={containerRef}
        className={styles.map}
        role="region"
        aria-label={ariaLabel}
      />

      {failed && (
        <div className={styles.fallback} role="alert">
          {errorMessage}
        </div>
      )}

      <div className={styles.attribution}>
        {attribution}
      </div>
    </div>
  )
}
