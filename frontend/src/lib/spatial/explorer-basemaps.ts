import type { StyleSpecification } from 'maplibre-gl'
import { createExplorerStyle } from './explorer-style'

export type ExplorerBasemap =
  | 'liberty'
  | 'positron'
  | 'dark'
  | 'local'

export const DEFAULT_BASEMAP: ExplorerBasemap = 'liberty'

export const EXPLORER_BASEMAPS = [
  'liberty',
  'positron',
  'dark',
  'local',
] as const

const BASEMAP_URLS = {
  liberty: 'https://tiles.openfreemap.org/styles/liberty',
  positron: 'https://tiles.openfreemap.org/styles/positron',
  dark: 'https://tiles.openfreemap.org/styles/dark',
} as const

export async function loadExplorerBasemap(
  basemap: ExplorerBasemap,
  signal: AbortSignal,
): Promise<StyleSpecification> {
  if (basemap === 'local') {
    return createExplorerStyle()
  }

  const response = await fetch(BASEMAP_URLS[basemap], {
    signal,
    credentials: 'omit',
  })

  if (!response.ok) {
    throw new Error(`Basemap HTTP ${response.status}`)
  }

  const style = await response.json() as StyleSpecification

  if (
    style.version !== 8 ||
    !style.sources ||
    !Array.isArray(style.layers)
  ) {
    throw new Error('Invalid basemap style')
  }

  return style
}
