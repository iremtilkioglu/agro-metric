import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import type { LandTrendResponse } from '../../src/types/api.generated'

const apiOrigin = 'http://127.0.0.1:8000'

const format = new Intl.NumberFormat('tr-TR', {
  maximumFractionDigits: 2,
})

test.beforeEach(async ({ page }) => {
  await page.goto(
    '/tr/tarim-alanlari?' +
    new URLSearchParams({
      landProvince: '35',
      landYearStart: '2020',
      landYearEnd: '2025',
      landUnit: 'ha',
    }).toString(),
  )

  await expect(
    page.getByRole('heading', {
      name: 'Yıllık tarım alanı verileri',
    }),
  ).toBeVisible()
})

test('changes area units without changing source data', async ({
  page,
  request,
}) => {
  const response = await request.get(
    apiOrigin + '/api/v1/analytics/land-trend',
    {
      params: {
        province_code: '35',
        year_start: 2020,
        year_end: 2025,
      },
    },
  )

  expect(response.ok()).toBe(true)

  const trend: LandTrendResponse = await response.json()
  const point = trend.data.find((item) => item.year === 2025)

  expect(point).toBeDefined()
  expect(point?.total_area_hectares).not.toBeNull()
  expect(point?.total_area_da).not.toBeNull()

  const table = page.getByRole('table', {
    name: /İzmir/,
  })

  const row = table.getByRole('row').filter({
    has: page.getByRole('rowheader', {
      name: '2025',
      exact: true,
    }),
  })

  await expect(
    table.getByRole('columnheader', {
      name: 'Alan (ha)',
      exact: true,
    }),
  ).toBeVisible()

  await expect(row.getByRole('cell').first())
    .toHaveText(format.format(point!.total_area_hectares!))

  const decare = page.getByRole('button', {
    name: 'Dekar (da)',
    exact: true,
  })

  await decare.click()

  await expect(decare).toHaveAttribute(
    'aria-pressed', 'true',
  )

  await expect(
    table.getByRole('columnheader', {
      name: 'Alan (da)',
      exact: true,
    }),
  ).toBeVisible()

  await expect(row.getByRole('cell').first())
    .toHaveText(format.format(point!.total_area_da!))

  await page.reload()

  await expect(decare).toHaveAttribute(
    'aria-pressed', 'true',
  )
})

test('compares two provinces and downloads matching CSV data', async ({
  page,
  request,
}) => {
  await page.getByLabel('Karşılaştırılacak il', {
    exact: true,
  }).selectOption('04')

  await expect(
    page.getByRole('table', { name: /İzmir/ }),
  ).toBeVisible()

  await expect(
    page.getByRole('table', { name: /Ağrı/ }),
  ).toBeVisible()

  const downloadPromise = page.waitForEvent('download')

  await page.getByRole('button', {
    name: 'CSV indir',
    exact: true,
  }).click()

  const download = await downloadPromise

  expect(download.suggestedFilename())
    .toBe('agro-metric-land-35-04-2020-2025.csv')

  expect(await download.failure()).toBeNull()

  const path = await download.path()
  const bytes = await readFile(path)

  expect([...bytes.subarray(0, 3)])
    .toEqual([239, 187, 191])

  const csv = bytes.toString('utf8').slice(1)

  const lines = csv.split(
    String.fromCharCode(13, 10),
  )

  expect(lines).toHaveLength(13)

  expect(lines[0]).toBe([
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
  ].map((value) => '"' + value + '"').join(','))

  const expectedRows: string[] = []

  for (const code of ['35', '04']) {
    const response = await request.get(
      apiOrigin + '/api/v1/analytics/land-trend',
      {
        params: {
          province_code: code,
          year_start: 2020,
          year_end: 2025,
        },
      },
    )

    expect(response.ok()).toBe(true)

    const trend: LandTrendResponse = await response.json()

    for (const point of [...trend.data].sort(
      (a, b) => a.year - b.year,
    )) {
      expectedRows.push([
        trend.province_code,
        trend.province_name,
        trend.indicator_code ?? 'total_agricultural_area',
        point.year,
        point.total_area_da,
        point.total_area_hectares,
        point.annual_change_pct,
        point.provinces_with_numeric_data,
        point.expected_province_count,
        point.coverage_percentage,
        point.is_complete_coverage,
      ].map((value) =>
        value === null || value === undefined
          ? ''
          : '"' + String(value).replaceAll('"', '""') + '"',
      ).join(','))
    }
  }

  expect(lines.slice(1)).toEqual(expectedRows)
})
