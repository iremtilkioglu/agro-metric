import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LocateFixed } from 'lucide-react'
import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import type {
  ExplorerGeoJSON,
  ExplorerMode,
} from '../../lib/spatial/explorer-metrics'
import {
  createExplorerStyle,
  EXPLORER_BOUNDS,
  EXPLORER_LAYERS,
  EXPLORER_SOURCE,
} from '../../lib/spatial/explorer-style'
import {
  DEFAULT_BASEMAP,
  loadExplorerBasemap,
  type ExplorerBasemap,
} from '../../lib/spatial/explorer-basemaps'
import { SELECTED_PROVINCE_COLOR } from '../../lib/spatial/production-color-scale'
import {
  DEFAULT_EXPLORER_LAYER_SETTINGS,
  type ExplorerLayerSettings,
} from '../../lib/spatial/explorer-layer-settings'
import 'maplibre-gl/dist/maplibre-gl.css'
import styles from './ExplorerMap.module.css'

maplibregl.setWorkerUrl(workerUrl)

function resetExplorerCamera(
  map: maplibregl.Map,
  mode: ExplorerMode,
) {
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches

  map.stop()

  map.fitBounds(EXPLORER_BOUNDS, {
    pitch: mode === 'production-3d' ? 42 : 0,
    bearing: 0,
    padding: 48,
    duration: reducedMotion ? 0 : 700,
    maxZoom: 6,
  })
}

interface ExplorerMapProps {
  basemap?: ExplorerBasemap
  layerSettings?: ExplorerLayerSettings
  data: ExplorerGeoJSON
  mode: ExplorerMode
  selectedProvince: string | null
  onProvinceSelect: (code: string) => void
}

export default function ExplorerMap({
  basemap = DEFAULT_BASEMAP,
  layerSettings = DEFAULT_EXPLORER_LAYER_SETTINGS,
  data,
  mode,
  selectedProvince,
  onProvinceSelect,
}: ExplorerMapProps) {
  const { t } = useTranslation()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const dataRef = useRef(data)
  const selectRef = useRef(onProvinceSelect)

  const [loadedMap, setLoadedMap] =
    useState<maplibregl.Map | null>(null)

  const [failed, setFailed] = useState(false)
  const [styleRevision, setStyleRevision] = useState(0)
  const [basemapFailed, setBasemapFailed] = useState(false)

  useEffect(() => {
    dataRef.current = data
    selectRef.current = onProvinceSelect
  }, [data, onProvinceSelect])

  useEffect(() => {
    const container = containerRef.current

    if (!container) return

    let map: maplibregl.Map

    try {
      map = new maplibregl.Map({
        container,
        style: createExplorerStyle(),
        bounds: EXPLORER_BOUNDS,
        fitBoundsOptions: {
          padding: 40,
          duration: 0,
        },
        minZoom: 1,
        maxZoom: 12,
        maxPitch: 65,
        renderWorldCopies: false,
        scrollZoom: false,
        attributionControl: {
          compact: true,
          customAttribution: '© OpenStreetMap contributors',
        },
      })
    } catch {
      const frame = requestAnimationFrame(() => {
        setFailed(true)
      })

      return () => cancelAnimationFrame(frame)
    }

    mapRef.current = map

    map.addControl(
      new maplibregl.NavigationControl({
        visualizePitch: true,
      }),
      'top-right',
    )

    map.addControl(
      new maplibregl.FullscreenControl(),
      'top-right',
    )

    map.on('style.load', () => {
      if (map.getSource(EXPLORER_SOURCE)) return

      const firstSymbol = map.getStyle().layers.find(
        (layer) => layer.type === 'symbol',
      )?.id
      map.addSource(EXPLORER_SOURCE, {
        type: 'geojson',
        data: dataRef.current,
      })

      map.addLayer({
        id: EXPLORER_LAYERS.fill,
        type: 'fill',
        source: EXPLORER_SOURCE,
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': 0.76,
        },
      }, firstSymbol)

      map.addLayer({
        id: EXPLORER_LAYERS.border,
        type: 'line',
        source: EXPLORER_SOURCE,
        paint: {
          'line-color': '#FAF9F4',
          'line-width': 0.9,
        },
      }, firstSymbol)

      map.addLayer({
        id: EXPLORER_LAYERS.extrusion,
        type: 'fill-extrusion',
        source: EXPLORER_SOURCE,
        layout: {
          visibility: 'none',
        },
        paint: {
          'fill-extrusion-color': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            SELECTED_PROVINCE_COLOR,
            ['get', 'color'],
          ],
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': 0,
          'fill-extrusion-opacity': 0.95,
          'fill-extrusion-vertical-gradient': true,
        },
      }, firstSymbol)

      map.addLayer({
        id: EXPLORER_LAYERS.selection,
        type: 'line',
        source: EXPLORER_SOURCE,
        paint: {
          'line-color': SELECTED_PROVINCE_COLOR,
          'line-width': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            3,
            0,
          ],
        },
      }, firstSymbol)

      setFailed(false)
      setLoadedMap(map)
      setStyleRevision((revision) => revision + 1)
    })

    for (const layer of [
        EXPLORER_LAYERS.fill,
        EXPLORER_LAYERS.extrusion,
      ]) {
        map.on('click', layer, (event) => {
          const code =
            event.features?.[0]?.properties?.province_code

          if (typeof code === 'string') {
            selectRef.current(code)
          }
        })

        map.on('mouseenter', layer, () => {
          map.getCanvas().style.cursor = 'pointer'
        })

        map.on('mouseleave', layer, () => {
          map.getCanvas().style.cursor = ''
        })
      }

    const observer = new ResizeObserver(() => {
      map.resize()
    })

    observer.observe(container)

    return () => {
      observer.disconnect()
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current

    if (!map || loadedMap !== map) return

    const source = map.getSource<maplibregl.GeoJSONSource>(
      EXPLORER_SOURCE,
    )

    if (!source) return

    source.setData(data)

    for (const feature of data.features) {
      const code = feature.properties.province_code

      map.setFeatureState(
        { source: EXPLORER_SOURCE, id: code },
        { selected: code === selectedProvince },
      )
    }
  }, [data, selectedProvince, loadedMap, styleRevision])

  useEffect(() => {
    const map = mapRef.current

    if (!map || loadedMap !== map) return

    if (!map.getLayer(EXPLORER_LAYERS.extrusion)) return

    const is3D = mode === 'production-3d'

    map.setLayoutProperty(
      EXPLORER_LAYERS.fill,
      'visibility',
      is3D ? 'none' : 'visible',
    )

    map.setLayoutProperty(
      EXPLORER_LAYERS.extrusion,
      'visibility',
      is3D ? 'visible' : 'none',
    )

    map.setLayoutProperty(
      EXPLORER_LAYERS.selection,
      'visibility',
      is3D ? 'none' : 'visible',
    )

    resetExplorerCamera(map, mode)

    if (is3D) {
      map.dragRotate.enable()
      map.touchZoomRotate.enableRotation()
    } else {
      map.dragRotate.disable()
      map.touchZoomRotate.disableRotation()
    }
  }, [mode, loadedMap, styleRevision])

  useEffect(() => {
    const map = mapRef.current

    if (!map || loadedMap !== map) return

    if (
      !map.getLayer(EXPLORER_LAYERS.fill) ||
      !map.getLayer(EXPLORER_LAYERS.extrusion) ||
      !map.getLayer(EXPLORER_LAYERS.border)
    ) return

    const opacity = Math.min(
      1,
      Math.max(0.2, layerSettings.opacity),
    )

    map.setPaintProperty(
      EXPLORER_LAYERS.fill,
      'fill-opacity',
      opacity,
    )

    map.setPaintProperty(
      EXPLORER_LAYERS.extrusion,
      'fill-extrusion-opacity',
      opacity,
    )

    map.setLayoutProperty(
      EXPLORER_LAYERS.border,
      'visibility',
      layerSettings.showBorders ? 'visible' : 'none',
    )
  }, [layerSettings, loadedMap, styleRevision])

  useEffect(() => {
    const map = mapRef.current

    if (!map || loadedMap !== map) return

    const controller = new AbortController()
    let active = true

    const timeout = window.setTimeout(
      () => controller.abort(),
      12000,
    )

    void loadExplorerBasemap(basemap, controller.signal)
      .then((style) => {
        if (!active) return

        map.setStyle(style, { diff: false })
        setBasemapFailed(false)
      })
      .catch(() => {
        if (!active) return

        map.setStyle(createExplorerStyle(), { diff: false })
        setBasemapFailed(true)
      })
      .finally(() => window.clearTimeout(timeout))

    return () => {
      active = false
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [basemap, loadedMap])

  return (
    <div className={styles.wrapper}>
      <div
        ref={containerRef}
        className={styles.map}
        role="region"
        aria-label={t('navigation.mapExplorer')}
      />

      {loadedMap && !failed && (
        <button
          type="button"
          className={styles.resetCamera}
          aria-label={t('mapExplorer.resetCamera')}
          title={t('mapExplorer.resetCamera')}
          onClick={() => {
            const map = mapRef.current
            if (map) resetExplorerCamera(map, mode)
          }}
        >
          <LocateFixed size={20} aria-hidden="true" />
        </button>
      )}

      {failed && (
        <div className={styles.fallback} role="alert">
          {t('productionMap.webglError')}
        </div>
      )}

      {basemapFailed && (
        <p role="status" className={styles.basemapNotice}>
          {t('mapExplorer.basemapUnavailable')}
        </p>
      )}
    </div>
  )
}
