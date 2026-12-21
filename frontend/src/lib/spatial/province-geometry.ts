import type {
  FeatureCollection,
  MultiPolygon,
} from 'geojson'

import type { ApiResponse } from '../api/client'

export interface ProvinceMapProperties {
  province_code: string
  province_name: string
}

export type ProvinceGeoJSON = FeatureCollection<
  MultiPolygon,
  ProvinceMapProperties
>

export function toProvinceGeoJSON(
  data: ApiResponse<'/api/v1/spatial/provinces'>,
): ProvinceGeoJSON {
  return {
    type: 'FeatureCollection',
    features: data.features.map((feature) => ({
      type: 'Feature',
      id: feature.properties.province_code,
      geometry: {
        type: 'MultiPolygon',
        coordinates: feature.geometry.coordinates,
      },
      properties: {
        province_code: feature.properties.province_code,
        province_name: feature.properties.province_name,
      },
    })),
  }
}
