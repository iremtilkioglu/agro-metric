import type { ProvinceGeoJSON } from './province-geometry'
import type { ProvinceProduction } from './province-production'
import { indexProvinceProduction } from './province-production'
import {
  createProductionColorScale,
  getProvinceProductionColor,
} from './production-color-scale'

export type ExplorerMode = '2d' | 'production-3d'

export const MAX_EXTRUSION_HEIGHT = 180_000

export function createExplorerScale(
  production: readonly ProvinceProduction[],
) {
  const colors = createProductionColorScale(production)

  const maxProduction = production.reduce((max, province) => {
    const value = province.production_tonnes

    return province.value_status === 'REPORTED' &&
      value != null &&
      Number.isFinite(value) &&
      value > 0
      ? Math.max(max, value)
      : max
  }, 0)

  return {
    colors,
    maxProduction,
  }
}

export type ExplorerScale = ReturnType<
  typeof createExplorerScale
>

export function createExplorerGeoJSON(
  geometry: ProvinceGeoJSON,
  production: readonly ProvinceProduction[],
  reference: ExplorerScale = createExplorerScale(production),
) {
  const byCode = indexProvinceProduction(production)
  const scale = reference.colors
  const maxProduction = reference.maxProduction

  return {
    ...geometry,
    features: geometry.features.map((feature) => {
      const province = byCode.get(
        feature.properties.province_code,
      )

      const value = province?.production_tonnes ?? null

      const height =
        province?.value_status === 'REPORTED' &&
        value != null &&
        Number.isFinite(value) &&
        value > 0 &&
        maxProduction > 0
          ? (value / maxProduction) * MAX_EXTRUSION_HEIGHT
          : 0

      return {
        ...feature,
        properties: {
          ...feature.properties,
          production_tonnes: value,
          value_status: province?.value_status ?? 'ABSENT',
          color: getProvinceProductionColor(province, scale),
          height,
        },
      }
    }),
  }
}

export type ExplorerGeoJSON = ReturnType<
  typeof createExplorerGeoJSON
>
