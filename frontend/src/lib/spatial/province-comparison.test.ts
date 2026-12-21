import { describe, expect, it } from 'vitest'
import { createProvinceComparison } from './province-comparison'
import { annualProductionFixture } from '../analytics/analytics.fixtures'
import { productionFixture } from './spatial.fixtures'

const annualResults = [
  annualProductionFixture(2021, [
    productionFixture('35', 400),
    productionFixture('01', 150),
  ]),
  annualProductionFixture(2020, [
    productionFixture('01', 100),
    productionFixture('35', 300),
  ]),
]

describe('createProvinceComparison', () => {
  it('calculates the selected-year difference', () => {
    const result = createProvinceComparison(
      annualResults,
      [2020, 2021],
      '35',
      '01',
      2021,
    )

    expect(result?.first?.production_tonnes).toBe(400)
    expect(result?.second?.production_tonnes).toBe(150)
    expect(result?.difference).toBe(250)
  })

  it('preserves the direction of the difference', () => {
    const result = createProvinceComparison(
      annualResults,
      [2020, 2021],
      '01',
      '35',
      2021,
    )

    expect(result?.difference).toBe(-250)
  })

  it('sorts and deduplicates requested years', () => {
    const result = createProvinceComparison(
      annualResults,
      [2021, 2020, 2021],
      '01',
      '35',
      2021,
    )

    expect(result?.points).toEqual([
      { year: 2020, first: 100, second: 300 },
      { year: 2021, first: 150, second: 400 },
    ])
  })

  it('preserves missing years as null', () => {
    const result = createProvinceComparison(
      annualResults,
      [2020, 2021, 2022],
      '01',
      '35',
      2022,
    )

    expect(result?.points[2]).toEqual({
      year: 2022,
      first: null,
      second: null,
    })

    expect(result?.difference).toBeNull()
  })

  it('calculates a difference against explicit zero', () => {
    const result = createProvinceComparison(
      [
        annualProductionFixture(2020, [
          productionFixture('01', 100),
          productionFixture('35', 0, 'ZERO'),
        ]),
      ],
      [2020],
      '01',
      '35',
      2020,
    )

    expect(result?.difference).toBe(100)
    expect(result?.points[0].second).toBe(0)
  })

  it.each(['MISSING', 'ABSENT'] as const)(
    'does not calculate a difference against %s',
    (status) => {
      const result = createProvinceComparison(
        [
          annualProductionFixture(2020, [
            productionFixture('01', 100),
            productionFixture('35', null, status),
          ]),
        ],
        [2020],
        '01',
        '35',
        2020,
      )

      expect(result?.difference).toBeNull()
      expect(result?.points[0].second).toBeNull()
    },
  )

  it('handles an unknown province', () => {
    const result = createProvinceComparison(
      annualResults,
      [2020],
      '01',
      '99',
      2020,
    )

    expect(result?.second).toBeUndefined()
    expect(result?.difference).toBeNull()
  })

  it('rejects comparison of the same province', () => {
    expect(createProvinceComparison(
      annualResults,
      [2020],
      '01',
      '01',
      2020,
    )).toBeNull()
  })

  it.each([
    ['', '35'],
    ['01', ''],
  ])('rejects empty province codes', (first, second) => {
    expect(createProvinceComparison(
      annualResults,
      [2020],
      first,
      second,
      2020,
    )).toBeNull()
  })

  it('handles an empty annual dataset', () => {
    const result = createProvinceComparison(
      [],
      [2020],
      '01',
      '35',
      2020,
    )

    expect(result?.difference).toBeNull()
    expect(result?.points).toEqual([
      { year: 2020, first: null, second: null },
    ])
  })
})

describe('province comparison defensive validation', () => {
  it.each([-100, NaN, Infinity, -Infinity])(
    'rejects invalid production value %s',
    (value) => {
      const result = createProvinceComparison(
        [
          annualProductionFixture(2020, [
            productionFixture('01', 100),
            productionFixture('35', value),
          ]),
        ],
        [2020],
        '01',
        '35',
        2020,
      )

      expect(result?.difference).toBeNull()
      expect(result?.points).toEqual([
        { year: 2020, first: 100, second: null },
      ])
    },
  )
})
