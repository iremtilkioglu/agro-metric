import type { ApiResponse } from '../api/client'
import type { ProvinceProduction } from '../spatial/province-production'
import { indexProvinceProduction } from '../spatial/province-production'

type AnnualProduction =
  ApiResponse<'/api/v1/analytics/production-map'>

type Province =
  ApiResponse<'/api/v1/metadata/provinces'>[number]

export interface ProductionMatrixCell {
  year: number
  production: ProvinceProduction | undefined
}

export interface ProductionMatrixRow {
  provinceCode: string
  provinceName: string
  cells: ProductionMatrixCell[]
  reportedTotal: number | null
  numericYears: number
  expectedYears: number
  isComplete: boolean
}

export function createProductionMatrix(
  provinces: readonly Province[],
  years: readonly number[],
  annualResults: readonly AnnualProduction[],
): ProductionMatrixRow[] {
  const byYear = new Map(
    annualResults.map((annual) => [
      annual.year,
      indexProvinceProduction(annual.data),
    ]),
  )

  return provinces.map((province) => {
    const cells = years.map((year) => ({
      year,
      production: byYear.get(year)?.get(
        province.province_code,
      ),
    }))

    const values = cells.flatMap(({ production }) => {
      const value = production?.production_tonnes

      return production &&
        (
          production.value_status === 'REPORTED' ||
          production.value_status === 'ZERO'
        ) &&
        value != null &&
        Number.isFinite(value) &&
        value >= 0
          ? [value]
          : []
    })

    return {
      provinceCode: province.province_code,
      provinceName: province.province_name,
      cells,
      reportedTotal: values.length > 0
        ? values.reduce((sum, value) => sum + value, 0)
        : null,
      numericYears: values.length,
      expectedYears: years.length,
      isComplete:
        years.length > 0 &&
        values.length === years.length,
    }
  })
}
