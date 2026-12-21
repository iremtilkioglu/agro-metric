import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Layers, RotateCcw } from 'lucide-react'
import {
  DEFAULT_EXPLORER_LAYER_SETTINGS,
  type ExplorerLayerSettings,
} from '../../../lib/spatial/explorer-layer-settings'
import styles from './ExplorerLayerControls.module.css'

interface ExplorerLayerControlsProps {
  settings: ExplorerLayerSettings
  onChange: (settings: ExplorerLayerSettings) => void
}

export function ExplorerLayerControls({
  settings,
  onChange,
}: ExplorerLayerControlsProps) {
  const { t } = useTranslation()
  const opacityId = useId()

  return (
    <details className={styles.panel}>
      <summary className={styles.summary}>
        <Layers size={18} aria-hidden="true" />
        {t('mapExplorer.layers.title')}
      </summary>

      <div className={styles.content}>
        <div className={styles.opacity}>
          <div className={styles.labelRow}>
            <label htmlFor={opacityId}>
              {t('mapExplorer.layers.opacity')}
            </label>

            <output htmlFor={opacityId}>
              {Math.round(settings.opacity * 100)}%
            </output>
          </div>

          <input
            id={opacityId}
            type="range"
            min={20}
            max={100}
            step={5}
            value={Math.round(settings.opacity * 100)}
            aria-valuetext={`${Math.round(settings.opacity * 100)}%`}
            onChange={(event) =>
              onChange({
                ...settings,
                opacity: Number(event.target.value) / 100,
              })
            }
          />
        </div>

        <label className={styles.checkbox}>
          <input
            type="checkbox"
            name="showBorders"
            checked={settings.showBorders}
            onChange={(event) =>
              onChange({
                ...settings,
                showBorders: event.target.checked,
              })
            }
          />
          {t('mapExplorer.layers.borders')}
        </label>

        <button
          type="button"
          className={styles.reset}
          onClick={() =>
            onChange(DEFAULT_EXPLORER_LAYER_SETTINGS)
          }
        >
          <RotateCcw size={16} aria-hidden="true" />
          {t('mapExplorer.layers.reset')}
        </button>
      </div>
    </details>
  )
}
