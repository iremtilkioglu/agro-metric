import type { ApiResponse } from '../api/client'
import { downloadCsv } from './csv'

type AnnualProduction =
  ApiResponse<'/api/v1/analytics/production-map'>

const PRODUCTION_HEADERS = [
  'province_code',
  'province_name',
  'crop_code',
  'crop_name',
  'year',
  'production_tonnes',
  'production_share_pct',
  'rank',
  'value_status',
] as const

export function exportProductionCsv(
  filename: string,
  annualResults: readonly AnnualProduction[],
  provinceCodes?: readonly string[],
): void {
  const selectedCodes = provinceCodes
    ? new Set(provinceCodes)
    : null

  const rows = [...annualResults]
    .sort((a, b) => a.year - b.year)
    .flatMap((annual) =>
      [...annual.data]
        .filter((province) =>
          !selectedCodes ||
          selectedCodes.has(province.province_code),
        )
        .sort((a, b) =>
          a.province_code.localeCompare(b.province_code),
        )
        .map((province) => [
          province.province_code,
          province.province_name,
          annual.crop_code,
          annual.crop_name,
          annual.year,
          province.production_tonnes,
          province.production_share_pct,
          province.rank,
          province.value_status,
        ]),
    )

  downloadCsv(filename, PRODUCTION_HEADERS, rows)
}
