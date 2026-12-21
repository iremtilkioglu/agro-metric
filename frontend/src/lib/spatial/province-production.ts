import type { ApiResponse } from '../api/client'

export type ProvinceProduction =
  ApiResponse<'/api/v1/analytics/production-map'>['data'][number]

export function indexProvinceProduction(
  data: readonly ProvinceProduction[],
): ReadonlyMap<string, ProvinceProduction> {
  return new Map(
    data.map((province) => [
      province.province_code,
      province,
    ]),
  )
}
