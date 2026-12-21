import type { ProvinceProduction } from './province-production'

export const PRODUCTION_COLORS = [
  '#DFE8CE',
  '#B6C99C',
  '#8BAA76',
  '#528563',
  '#174C38',
] as const

export const SELECTED_PROVINCE_COLOR = '#B94338'

export const STATUS_COLORS = {
  ZERO: '#E2EDE0',
  MISSING: '#EEE5D5',
  ABSENT: '#D8DCDE',
} as const

export interface ProductionColorClass {
  min: number
  max: number
  color: string
}

export function createProductionColorScale(
  provinces: readonly ProvinceProduction[],
): ProductionColorClass[] {
  const values = provinces
    .filter(
      (province) =>
        province.value_status === 'REPORTED' &&
        province.production_tonnes != null &&
        Number.isFinite(province.production_tonnes) &&
        province.production_tonnes > 0,
    )
    .map((province) => province.production_tonnes!)
    .sort((a, b) => a - b)

  if (values.length === 0) return []

  const classCount = Math.min(
    PRODUCTION_COLORS.length,
    new Set(values).size,
  )

  const boundaries: number[] = []

  for (let index = 1; index <= classCount; index++) {
    const position =
      Math.ceil((index * values.length) / classCount) - 1

    const boundary = values[position]

    if (boundaries.at(-1) !== boundary) {
      boundaries.push(boundary)
    }
  }

  return boundaries.map((max, index) => {
    const min =
      index === 0
        ? values[0]
        : values.find(
            (value) => value > boundaries[index - 1],
          ) ?? max

    const colorIndex =
      boundaries.length === 1
        ? 2
        : Math.round(
            (index * (PRODUCTION_COLORS.length - 1)) /
              (boundaries.length - 1),
          )

    return {
      min,
      max,
      color: PRODUCTION_COLORS[colorIndex],
    }
  })
}

export function getProvinceProductionColor(
  province: ProvinceProduction | undefined,
  scale: readonly ProductionColorClass[],
): string {
  if (!province) return STATUS_COLORS.ABSENT

  if (province.value_status !== 'REPORTED') {
    return STATUS_COLORS[province.value_status]
  }

  const value = province.production_tonnes

  if (
    value == null ||
    !Number.isFinite(value) ||
    value <= 0
  ) {
    return STATUS_COLORS.MISSING
  }

  return (
    scale.find((item) => value <= item.max)?.color ??
    scale.at(-1)?.color ??
    STATUS_COLORS.MISSING
  )
}
