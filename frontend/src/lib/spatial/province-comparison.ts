import type { ApiResponse } from '../api/client'
import type { ProvinceProduction } from './province-production'
import { getNonNegativeFiniteValue } from '../analytics/numeric-value'

type AnnualProduction =
  ApiResponse<'/api/v1/analytics/production-map'>

export interface ProvinceComparisonPoint {
  year: number
  first: number | null
  second: number | null
}

function getNumericProduction(
  province: ProvinceProduction | undefined,
): number | null {
  if (!province) return null

  if (
    province.value_status !== 'REPORTED' &&
    province.value_status !== 'ZERO'
  ) {
    return null
  }

  return getNonNegativeFiniteValue(province.production_tonnes)
}

export function createProvinceComparison(
  annualResults: readonly AnnualProduction[],
  years: readonly number[],
  firstCode: string,
  secondCode: string,
  selectedYear: number,
) {
  if (
    !firstCode ||
    !secondCode ||
    firstCode === secondCode
  ) {
    return null
  }

  const annualIndex = new Map(
    annualResults.map((result) => [
      result.year,
      result,
    ]),
  )

  const current = annualIndex.get(selectedYear)

  const first = current?.data.find(
    (province) => province.province_code === firstCode,
  )

  const second = current?.data.find(
    (province) => province.province_code === secondCode,
  )

  const firstValue = getNumericProduction(first)
  const secondValue = getNumericProduction(second)

  const difference =
    firstValue !== null && secondValue !== null
      ? firstValue - secondValue
      : null

  const points: ProvinceComparisonPoint[] =
    [...new Set(years)]
      .sort((a, b) => a - b)
      .map((year) => {
        const annual = annualIndex.get(year)

        return {
          year,
          first: getNumericProduction(
            annual?.data.find(
              (province) =>
                province.province_code === firstCode,
            ),
          ),
          second: getNumericProduction(
            annual?.data.find(
              (province) =>
                province.province_code === secondCode,
            ),
          ),
        }
      })

  return {
    first,
    second,
    difference,
    points,
  }
}
