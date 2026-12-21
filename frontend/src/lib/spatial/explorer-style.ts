import type {
  LngLatBoundsLike,
  StyleSpecification,
} from 'maplibre-gl'

export const EXPLORER_SOURCE = 'explorer-provinces'

export const EXPLORER_LAYERS = {
  fill: 'explorer-fill',
  border: 'explorer-border',
  extrusion: 'explorer-extrusion',
  selection: 'explorer-selection',
} as const

export const EXPLORER_BOUNDS: LngLatBoundsLike = [
  [25.5, 35.5],
  [45.0, 42.5],
]

export function createExplorerStyle(): StyleSpecification {
  return {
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
    light: {
      anchor: 'viewport',
      color: '#FFFFFF',
      intensity: 0.45,
      position: [1.5, 210, 45],
    },
  }
}
