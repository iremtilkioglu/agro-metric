import { describe, expect, it } from 'vitest'
import { createProductionMatrix } from './production-matrix'
import { annualProductionFixture } from './analytics.fixtures'
import { productionFixture } from '../spatial/spatial.fixtures'

const provinces = [
  { province_code: '01', province_name: 'Adana' },
  { province_code: '35', province_name: 'Izmir' },
]

describe('createProductionMatrix', () => {
  it('joins observations by province and year', () => {
    const result = createProductionMatrix(
      provinces,
      [2020, 2021],
      [
        annualProductionFixture(2021, [
          productionFixture('35', 400),
          productionFixture('01', 200),
        ]),
        annualProductionFixture(2020, [
          productionFixture('01', 100),
          productionFixture('35', 300),
        ]),
      ],
    )

    expect(result.map((row) => row.provinceCode))
      .toEqual(['01', '35'])

    expect(result.map((row) => row.reportedTotal))
      .toEqual([300, 700])

    expect(result[0].cells.map(
      (cell) => cell.production?.production_tonnes,
    )).toEqual([100, 200])

    expect(result.every((row) => row.isComplete))
      .toBe(true)
  })

  it('includes explicit zero in numeric coverage', () => {
    const [row] = createProductionMatrix(
      [provinces[0]],
      [2020, 2021],
      [
        annualProductionFixture(2020, [
          productionFixture('01', 100),
        ]),
        annualProductionFixture(2021, [
          productionFixture('01', 0, 'ZERO'),
        ]),
      ],
    )

    expect(row.reportedTotal).toBe(100)
    expect(row.numericYears).toBe(2)
    expect(row.expectedYears).toBe(2)
    expect(row.isComplete).toBe(true)
  })

  it('preserves an all-zero subtotal', () => {
    const [row] = createProductionMatrix(
      [provinces[0]],
      [2020],
      [
        annualProductionFixture(2020, [
          productionFixture('01', 0, 'ZERO'),
        ]),
      ],
    )

    expect(row.reportedTotal).toBe(0)
    expect(row.isComplete).toBe(true)
  })

  it('marks partial subtotals as incomplete', () => {
    const [row] = createProductionMatrix(
      [provinces[0]],
      [2020, 2021, 2022],
      [
        annualProductionFixture(2020, [
          productionFixture('01', 100),
        ]),
        annualProductionFixture(2021, [
          productionFixture('01', null, 'MISSING'),
        ]),
      ],
    )

    expect(row.reportedTotal).toBe(100)
    expect(row.numericYears).toBe(1)
    expect(row.expectedYears).toBe(3)
    expect(row.isComplete).toBe(false)

    expect(row.cells[1].production?.value_status)
      .toBe('MISSING')

    expect(row.cells[2].production).toBeUndefined()
  })

  it('returns null when no numeric data exists', () => {
    const [row] = createProductionMatrix(
      [provinces[0]],
      [2020, 2021],
      [
        annualProductionFixture(2020, [
          productionFixture('01', null, 'MISSING'),
        ]),
        annualProductionFixture(2021, [
          productionFixture('01', null, 'ABSENT'),
        ]),
      ],
    )

    expect(row.reportedTotal).toBeNull()
    expect(row.numericYears).toBe(0)
    expect(row.isComplete).toBe(false)
  })

  it.each([-100, NaN, Infinity, -Infinity])(
    'excludes invalid numeric value %s',
    (value) => {
      const [row] = createProductionMatrix(
        [provinces[0]],
        [2020],
        [
          annualProductionFixture(2020, [
            productionFixture('01', value),
          ]),
        ],
      )

      expect(row.reportedTotal).toBeNull()
      expect(row.numericYears).toBe(0)
      expect(row.isComplete).toBe(false)
    },
  )

  it('preserves all 81 metadata provinces', () => {
    const allProvinces = Array.from(
      { length: 81 },
      (_, index) => ({
        province_code: String(index + 1).padStart(2, '0'),
        province_name: `Province ${index + 1}`,
      }),
    )

    const result = createProductionMatrix(
      allProvinces,
      [2020],
      [
        annualProductionFixture(2020, [
          productionFixture('35', 500),
        ]),
      ],
    )

    expect(result).toHaveLength(81)
    expect(result.filter((row) => row.isComplete))
      .toHaveLength(1)

    expect(result.find(
      (row) => row.provinceCode === '35',
    )?.reportedTotal).toBe(500)
  })

  it('handles an empty period', () => {
    const [row] = createProductionMatrix(
      [provinces[0]],
      [],
      [],
    )

    expect(row.cells).toEqual([])
    expect(row.reportedTotal).toBeNull()
    expect(row.expectedYears).toBe(0)
    expect(row.isComplete).toBe(false)
  })

  it('handles empty province metadata', () => {
    expect(createProductionMatrix([], [2020], []))
      .toEqual([])
  })
})
