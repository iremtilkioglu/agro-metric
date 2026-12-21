import { describe, expect, it } from 'vitest'
import {
  createProductionColorScale,
  getProvinceProductionColor,
} from './production-color-scale'
import type { ProvinceProduction } from './province-production'

function observation(
  value: number | null,
  status: ProvinceProduction['value_status'] = 'REPORTED',
  code = '01',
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

describe('createProductionColorScale', () => {
  it('creates five expected quantile classes', () => {
    const data = [
      100, 10, 90, 20, 80,
      30, 70, 40, 60, 50,
    ].map((value) => observation(value))

    expect(createProductionColorScale(data)).toEqual([
      { min: 10, max: 20, color: '#DFE8CE' },
      { min: 30, max: 40, color: '#B6C99C' },
      { min: 50, max: 60, color: '#8BAA76' },
      { min: 70, max: 80, color: '#528563' },
      { min: 90, max: 100, color: '#174C38' },
    ])
  })

  it('returns no classes for empty input', () => {
    expect(createProductionColorScale([])).toEqual([])
  })

  it('excludes zero, missing and absent observations', () => {
    const data = [
      observation(0, 'ZERO'),
      observation(null, 'MISSING'),
      observation(null, 'ABSENT'),
    ]

    expect(createProductionColorScale(data)).toEqual([])
  })

  it('excludes invalid reported numeric values', () => {
    const data = [
      observation(null),
      observation(0),
      observation(-10),
      observation(Number.NaN),
      observation(Number.POSITIVE_INFINITY),
      observation(Number.NEGATIVE_INFINITY),
      observation(100),
    ]

    expect(createProductionColorScale(data)).toEqual([
      { min: 100, max: 100, color: '#8BAA76' },
    ])
  })

  it('uses one class for identical positive values', () => {
    const data = Array.from(
      { length: 81 },
      () => observation(250),
    )

    expect(createProductionColorScale(data)).toEqual([
      { min: 250, max: 250, color: '#8BAA76' },
    ])
  })

  it('uses distinct colors for two distinct values', () => {
    const data = [
      observation(10),
      observation(10),
      observation(100),
      observation(100),
    ]

    expect(createProductionColorScale(data)).toEqual([
      { min: 10, max: 10, color: '#DFE8CE' },
      { min: 100, max: 100, color: '#174C38' },
    ])
  })

  it('merges repeated quantile boundaries', () => {
    const data = [
      ...Array.from({ length: 20 }, () => observation(10)),
      observation(20),
      observation(30),
      observation(40),
      observation(50),
    ]

    expect(createProductionColorScale(data)).toEqual([
      { min: 10, max: 10, color: '#DFE8CE' },
      { min: 20, max: 50, color: '#174C38' },
    ])
  })

  it('does not mutate the input array', () => {
    const data = Object.freeze([
      observation(30),
      observation(10),
      observation(20),
    ])

    createProductionColorScale(data)

    expect(data.map((item) => item.production_tonnes))
      .toEqual([30, 10, 20])
  })

  it('is independent of input order', () => {
    const data = [10, 20, 30, 40, 50]
      .map((value) => observation(value))

    expect(createProductionColorScale(data))
      .toEqual(createProductionColorScale([...data].reverse()))
  })

  it('assigns every observed value to exactly one legend class', () => {
    const data = [
      0.25, 1.5, 2.5, 2.5, 10,
      15, 100, 250, 1000, 5000,
    ].map((value) => observation(value))

    const scale = createProductionColorScale(data)

    for (const item of data) {
      const value = item.production_tonnes!

      const matches = scale.filter(
        (entry) => value >= entry.min && value <= entry.max,
      )

      expect(matches).toHaveLength(1)
      expect(getProvinceProductionColor(item, scale))
        .toBe(matches[0].color)
    }
  })
})

describe('getProvinceProductionColor', () => {
  const scale = createProductionColorScale(
    [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]
      .map((value) => observation(value)),
  )

  it.each([
    [10, '#DFE8CE'],
    [20, '#DFE8CE'],
    [30, '#B6C99C'],
    [40, '#B6C99C'],
    [50, '#8BAA76'],
    [60, '#8BAA76'],
    [70, '#528563'],
    [80, '#528563'],
    [90, '#174C38'],
    [100, '#174C38'],
  ])('assigns %s tonnes to %s', (value, color) => {
    expect(getProvinceProductionColor(
      observation(value),
      scale,
    )).toBe(color)
  })

  it('distinguishes explicit zero', () => {
    expect(getProvinceProductionColor(
      observation(0, 'ZERO'),
      scale,
    )).toBe('#E2EDE0')
  })

  it('distinguishes missing observations', () => {
    expect(getProvinceProductionColor(
      observation(null, 'MISSING'),
      scale,
    )).toBe('#EEE5D5')
  })

  it('distinguishes absent observations', () => {
    expect(getProvinceProductionColor(
      observation(null, 'ABSENT'),
      scale,
    )).toBe('#D8DCDE')
  })

  it('handles a province without an analytical record', () => {
    expect(getProvinceProductionColor(undefined, scale))
      .toBe('#D8DCDE')
  })

  it.each([
    null,
    0,
    -1,
    Number.NaN,
    Number.POSITIVE_INFINITY,
  ])('handles invalid reported value %s', (value) => {
    expect(getProvinceProductionColor(
      observation(value),
      scale,
    )).toBe('#EEE5D5')
  })

  it('handles an empty reference scale', () => {
    expect(getProvinceProductionColor(
      observation(100),
      [],
    )).toBe('#EEE5D5')
  })
})
