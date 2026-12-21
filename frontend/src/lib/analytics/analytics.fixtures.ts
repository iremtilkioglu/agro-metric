import type {
  ProductionMapResponse,
  ProductionMapItem,
} from '../../types/api.generated'

export function annualProductionFixture(
  year: number,
  data: ProductionMapItem[],
): ProductionMapResponse {
  const reported = data.filter(
    (item) => item.value_status === 'REPORTED',
  )

  const zero = data.filter(
    (item) => item.value_status === 'ZERO',
  )

  const missing = data.filter(
    (item) => item.value_status === 'MISSING',
  )

  const absent = data.filter(
    (item) => item.value_status === 'ABSENT',
  )

  const numericCount = reported.length + zero.length

  return {
    crop_code: 'test-crop',
    crop_name: 'Test crop',
    category_code: 'fruits',
    year,
    returned_count: data.length,
    reported_production_tonnes: numericCount > 0
      ? reported.reduce(
          (sum, item) => sum + (item.production_tonnes ?? 0),
          0,
        )
      : null,
    reported_count: reported.length,
    zero_count: zero.length,
    missing_count: missing.length,
    absent_count: absent.length,
    provinces_with_numeric_data: numericCount,
    expected_province_count: data.length,
    coverage_percentage: data.length > 0
      ? numericCount / data.length * 100
      : 0,
    is_complete_coverage:
      data.length > 0 && numericCount === data.length,
    data,
  }
}
