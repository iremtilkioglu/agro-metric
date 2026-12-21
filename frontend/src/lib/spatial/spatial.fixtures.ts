import type { ProvinceProduction } from './province-production'
import type { ProvinceGeoJSON } from './province-geometry'

export function productionFixture(
  code: string,
  value: number | null,
  status: ProvinceProduction['value_status'] = 'REPORTED',
): ProvinceProduction {
  return {
    province_code: code,
    province_name: `Province ${code}`,
    production_tonnes: value,
    production_share_pct: null,
    rank: null,
    value_status: status,
  }
}

export function geometryFixture(
  codes: readonly string[],
): ProvinceGeoJSON {
  return {
    type: 'FeatureCollection',
    features: codes.map((code) => ({
      type: 'Feature',
      id: code,
      properties: {
        province_code: code,
        province_name: `Province ${code}`,
      },
      geometry: {
        type: 'MultiPolygon',
        coordinates: [
          [
            [
              [35, 38],
              [36, 38],
              [36, 39],
              [35, 39],
              [35, 38],
            ],
          ],
        ],
      },
    })),
  }
}
