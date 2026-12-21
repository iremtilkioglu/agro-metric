import { beforeEach, describe, expect, it, vi } from 'vitest'
import { downloadCsv } from './csv'
import { exportProductionCsv } from './production-csv'
import { exportLandCsv } from './land-csv'
import { annualProductionFixture } from '../analytics/analytics.fixtures'
import { productionFixture } from '../spatial/spatial.fixtures'
import type {
  LandTrendPoint,
  LandTrendResponse,
} from '../../types/api.generated'

vi.mock('./csv', () => ({
  downloadCsv: vi.fn(),
}))

const download = vi.mocked(downloadCsv)

beforeEach(() => {
  download.mockClear()
})

function landPoint(
  year: number,
  hectares: number | null,
  change: number | null = null,
): LandTrendPoint {
  return {
    year,
    total_area_hectares: hectares,
    total_area_da: hectares === null ? null : hectares * 10,
    annual_change_pct: change,
    provinces_with_numeric_data: hectares === null ? 0 : 1,
    expected_province_count: 1,
    coverage_percentage: hectares === null ? 0 : 100,
    is_complete_coverage: hectares !== null,
  }
}

function landTrend(
  data: LandTrendPoint[],
  code: string | null = '35',
  name: string | null = 'İzmir',
): LandTrendResponse {
  return {
    province_code: code,
    province_name: name,
    year_start: 2020,
    year_end: 2021,
    data,
  }
}

describe('exportProductionCsv', () => {
  it('exports the exact nine-column schema', () => {
    exportProductionCsv('production', [])

    expect(download).toHaveBeenCalledExactlyOnceWith(
      'production',
      [
        'province_code',
        'province_name',
        'crop_code',
        'crop_name',
        'year',
        'production_tonnes',
        'production_share_pct',
        'rank',
        'value_status',
      ],
      [],
    )
  })

  it('preserves production, share and rank', () => {
    const observation = {
      ...productionFixture('01', 250),
      production_share_pct: 12.5,
      rank: 3,
    }

    exportProductionCsv('production', [
      annualProductionFixture(2020, [observation]),
    ])

    expect(download.mock.calls[0][2]).toEqual([
      [
        '01', 'Province 01',
        'test-crop', 'Test crop',
        2020, 250, 12.5, 3, 'REPORTED',
      ],
    ])
  })

  it('preserves zero, missing and absent statuses', () => {
    exportProductionCsv('production', [
      annualProductionFixture(2020, [
        productionFixture('01', 0, 'ZERO'),
        productionFixture('02', null, 'MISSING'),
        productionFixture('03', null, 'ABSENT'),
      ]),
    ])

    const rows = download.mock.calls[0][2]

    expect(rows.map((row) => row[5]))
      .toEqual([0, null, null])

    expect(rows.map((row) => row[8]))
      .toEqual(['ZERO', 'MISSING', 'ABSENT'])
  })

  it('sorts by year and province code', () => {
    exportProductionCsv('production', [
      annualProductionFixture(2021, [
        productionFixture('35', 400),
        productionFixture('01', 200),
      ]),
      annualProductionFixture(2020, [
        productionFixture('35', 300),
        productionFixture('01', 100),
      ]),
    ])

    expect(download.mock.calls[0][2].map(
      (row) => [row[4], row[0]],
    )).toEqual([
      [2020, '01'],
      [2020, '35'],
      [2021, '01'],
      [2021, '35'],
    ])
  })

  it('exports only selected provinces', () => {
    exportProductionCsv(
      'comparison',
      [
        annualProductionFixture(2020, [
          productionFixture('01', 100),
          productionFixture('06', 200),
          productionFixture('35', 300),
        ]),
      ],
      ['35', '01'],
    )

    expect(download.mock.calls[0][2].map(
      (row) => row[0],
    )).toEqual(['01', '35'])
  })

  it('does not duplicate repeated selected province codes', () => {
    exportProductionCsv(
      'comparison',
      [
        annualProductionFixture(2020, [
          productionFixture('01', 100),
        ]),
      ],
      ['01', '01'],
    )

    expect(download.mock.calls[0][2]).toHaveLength(1)
  })

  it('exports no rows for an empty province selection', () => {
    exportProductionCsv(
      'production',
      [
        annualProductionFixture(2020, [
          productionFixture('01', 100),
        ]),
      ],
      [],
    )

    expect(download.mock.calls[0][2]).toEqual([])
  })

  it('does not mutate source observations', () => {
    const source = [
      annualProductionFixture(2021, [
        productionFixture('35', 400),
        productionFixture('01', 200),
      ]),
      annualProductionFixture(2020, [
        productionFixture('01', 100),
      ]),
    ]

    const original = structuredClone(source)

    exportProductionCsv('production', source)

    expect(source).toEqual(original)
  })

  it('exports all 810 province-year rows', () => {
    const annualResults = Array.from(
      { length: 10 },
      (_, yearIndex) => annualProductionFixture(
        2016 + yearIndex,
        Array.from(
          { length: 81 },
          (_, provinceIndex) => productionFixture(
            String(provinceIndex + 1).padStart(2, '0'),
            100,
          ),
        ),
      ),
    )

    exportProductionCsv('production', annualResults)

    const rows = download.mock.calls[0][2]

    expect(rows).toHaveLength(810)
    expect(rows.every((row) => row.length === 9)).toBe(true)

    expect(new Set(
      rows.map((row) => String(row[0]) + ':' + String(row[4])),
    ).size).toBe(810)
  })
})

describe('exportLandCsv', () => {
  it('exports the exact eleven-column schema', () => {
    exportLandCsv('land', [])

    expect(download).toHaveBeenCalledExactlyOnceWith(
      'land',
      [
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
      ],
      [],
    )
  })

  it('preserves both area units and annual change', () => {
    exportLandCsv('land', [
      landTrend([landPoint(2021, 125.5, -9.1)]),
    ])

    expect(download.mock.calls[0][2]).toEqual([
      [
        '35', 'İzmir', 'total_agricultural_area',
        2021, 1255, 125.5, -9.1,
        1, 1, 100, true,
      ],
    ])
  })

  it('preserves missing and zero area values', () => {
    exportLandCsv('land', [
      landTrend([
        landPoint(2020, null),
        landPoint(2021, 0),
      ]),
    ])

    const rows = download.mock.calls[0][2]

    expect(rows.map((row) => [row[4], row[5]]))
      .toEqual([[null, null], [0, 0]])

    expect(rows.map((row) => row[10]))
      .toEqual([false, true])
  })

  it('preserves national identity', () => {
    exportLandCsv('land', [
      landTrend([landPoint(2020, 1000)], null, null),
    ])

    const row = download.mock.calls[0][2][0]

    expect(row[0]).toBeNull()
    expect(row[1]).toBe('Türkiye')
  })

  it('preserves explicit indicator codes', () => {
    exportLandCsv('land', [
      {
        ...landTrend([landPoint(2020, 100)]),
        indicator_code: 'custom_indicator',
      },
    ])

    expect(download.mock.calls[0][2][0][2])
      .toBe('custom_indicator')
  })

  it('keeps comparison geographies separate', () => {
    exportLandCsv('comparison', [
      landTrend([
        landPoint(2021, 120),
        landPoint(2020, 100),
      ]),
      landTrend([
        landPoint(2021, 220),
        landPoint(2020, 200),
      ], '04', 'Ağrı'),
    ])

    expect(download.mock.calls[0][2].map(
      (row) => [row[0], row[3], row[5]],
    )).toEqual([
      ['35', 2020, 100],
      ['35', 2021, 120],
      ['04', 2020, 200],
      ['04', 2021, 220],
    ])
  })

  it('preserves partial coverage metadata', () => {
    const point = {
      ...landPoint(2020, 100),
      provinces_with_numeric_data: 80,
      expected_province_count: 81,
      coverage_percentage: 98.77,
      is_complete_coverage: false,
    }

    exportLandCsv('land', [
      landTrend([point], null, null),
    ])

    expect(download.mock.calls[0][2][0].slice(7))
      .toEqual([80, 81, 98.77, false])
  })

  it('does not mutate source trends', () => {
    const source = [
      landTrend([
        landPoint(2021, 120),
        landPoint(2020, 100),
      ]),
    ]

    const original = structuredClone(source)

    exportLandCsv('land', source)

    expect(source).toEqual(original)
  })
})
