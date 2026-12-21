import type { LandTrendResponse } from '../../types/api.generated'
import { downloadCsv } from './csv'

const LAND_HEADERS = [
  'province_code',
  'province_name',
  'indicator_code',
  'year',
  'total_area_da',
  'total_area_hectares',
  'annual_change_pct',
  'provinces_with_numeric_data',
  'expected_province_count',
  'coverage_percentage',
  'is_complete_coverage',
] as const

export function exportLandCsv(
  filename: string,
  trends: readonly LandTrendResponse[],
): void {
  const rows = trends.flatMap((trend) =>
    [...trend.data]
      .sort((a, b) => a.year - b.year)
      .map((point) => [
        trend.province_code ?? null,
        trend.province_name ?? 'Türkiye',
        trend.indicator_code ?? 'total_agricultural_area',
        point.year,
        point.total_area_da,
        point.total_area_hectares,
        point.annual_change_pct,
        point.provinces_with_numeric_data,
        point.expected_province_count,
        point.coverage_percentage,
        point.is_complete_coverage,
      ]),
  )

  downloadCsv(filename, LAND_HEADERS, rows)
}
