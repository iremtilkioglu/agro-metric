import { expect, test } from '@playwright/test'

const pear = '01.24.21.00.00.'
const tomato = '01.13.34.00.01.'

test.beforeEach(async ({ page }) => {
  await page.goto(
    '/tr/uretim-analizi?' +
    new URLSearchParams({
      productionAnalysisCategory: 'fruits',
      productionAnalysisCrop: pear,
      productionAnalysisProvince: '35',
      productionAnalysisYearStart: '2020',
      productionAnalysisYearEnd: '2025',
    }).toString(),
  )

  await expect(
    page.getByRole('combobox', {
      name: 'Ana ürün',
      exact: true,
    }),
  ).toHaveValue('Armut')
})

test('changes crop across categories and preserves URL state', async ({ page }) => {
  const crop = page.getByRole('combobox', {
    name: 'Ana ürün',
    exact: true,
  })

  await crop.click()
  await crop.fill('domates')

  await page.getByRole('option', {
    name: /Domates \(Sofralık\)/,
  }).click()

  await expect(crop).toHaveValue('Domates (Sofralık)')

  await expect.poll(() =>
    new URL(page.url()).searchParams.get(
      'productionAnalysisCrop',
    ),
  ).toBe(tomato)

  expect(
    new URL(page.url()).searchParams.get(
      'productionAnalysisCategory',
    ),
  ).toBe('vegetables')

  await page.reload()

  await expect(crop).toHaveValue('Domates (Sofralık)')
})

test('supports keyboard crop selection', async ({ page }) => {
  const crop = page.getByRole('combobox', {
    name: 'Ana ürün',
    exact: true,
  })

  await crop.focus()
  await crop.press('ArrowDown')

  await expect(crop).toHaveAttribute(
    'aria-expanded', 'true',
  )

  await crop.fill('domates (sofralik)')

  await expect(
    page.getByRole('listbox', {
      name: 'Ana ürün',
      exact: true,
    }).getByRole('option'),
  ).toHaveCount(1)

  await crop.press('ArrowDown')

  await expect(crop).toHaveAttribute(
    'aria-activedescendant', /.+/,
  )

  await crop.press('Enter')

  await expect(crop).toHaveValue('Domates (Sofralık)')
  await expect(crop).toHaveAttribute(
    'aria-expanded', 'false',
  )
  await expect(crop).toBeFocused()
})

test('closes crop search with Escape', async ({ page }) => {
  const crop = page.getByRole('combobox', {
    name: 'Ana ürün',
    exact: true,
  })

  await crop.click()
  await crop.fill('domates')

  await expect(page.getByRole('listbox')).toBeVisible()

  await crop.press('Escape')

  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(crop).toHaveValue('Armut')
  await expect(crop).toBeFocused()
})

test('handles unmatched crop searches', async ({ page }) => {
  const crop = page.getByRole('combobox', {
    name: 'Ana ürün',
    exact: true,
  })

  await crop.click()
  await crop.fill('zzzz-no-such-crop')

  await expect(
    page.getByRole('listbox', {
      name: 'Ana ürün',
      exact: true,
    }).getByRole('option'),
  ).toHaveCount(0)

  await expect(
    page.getByText('Eşleşen ürün bulunamadı.').first(),
  ).toBeVisible()

  await crop.press('Enter')
  await crop.press('Escape')

  await expect(crop).toHaveValue('Armut')
})

test('changes geography and period', async ({ page }) => {
  await page.getByLabel('Coğrafi kapsam', {
    exact: true,
  }).selectOption('06')

  await page.getByLabel('Başlangıç yılı', {
    exact: true,
  }).selectOption('2022')

  await page.getByLabel('Bitiş yılı', {
    exact: true,
  }).selectOption('2024')

  await expect.poll(() => {
    const params = new URL(page.url()).searchParams

    return [
      params.get('productionAnalysisProvince'),
      params.get('productionAnalysisYearStart'),
      params.get('productionAnalysisYearEnd'),
    ]
  }).toEqual(['06', '2022', '2024'])

  await page.reload()

  await expect(
    page.getByLabel('Coğrafi kapsam', { exact: true }),
  ).toHaveValue('06')

  await expect(
    page.getByLabel('Başlangıç yılı', { exact: true }),
  ).toHaveValue('2022')

  await expect(
    page.getByLabel('Bitiş yılı', { exact: true }),
  ).toHaveValue('2024')
})

test('adds and removes a comparison crop', async ({ page }) => {
  const comparison = page.getByRole('combobox', {
    name: 'Karşılaştırılacak ürün (isteğe bağlı)',
    exact: true,
  })

  await comparison.click()
  await comparison.fill('domates (sofralik)')

  await page.getByRole('option', {
    name: /Domates \(Sofralık\)/,
  }).click()

  await expect(comparison)
    .toHaveValue('Domates (Sofralık)')

  await expect.poll(() =>
    new URL(page.url()).searchParams.get(
      'productionAnalysisComparisonCrop',
    ),
  ).toBe(tomato)

  await expect(
    page.getByText('Dönem toplamı', { exact: true }),
  ).toHaveCount(2)

  await page.getByRole('button', {
    name: 'Karşılaştırmayı kaldır',
  }).click()

  await expect(comparison).toHaveValue('')

  await expect.poll(() =>
    new URL(page.url()).searchParams.has(
      'productionAnalysisComparisonCrop',
    ),
  ).toBe(false)

  await expect(
    page.getByText('Dönem toplamı', { exact: true }),
  ).toHaveCount(1)
})

test('exports filtered province production matching the API', async ({
  page,
  request,
}) => {
  const heatmap = page.getByRole('region', {
    name: 'İllere göre üretim yoğunluğu',
    exact: true,
  })

  await expect(heatmap.getByRole('table')).toBeVisible()

  await page.getByRole('searchbox', {
    name: 'İl adı veya kodu ara...',
    exact: true,
  }).fill('izmir')

  await expect(
    heatmap.getByRole('rowheader', {
      name: /^35\s*İzmir$/,
    }),
  ).toBeVisible()

  await expect(
    heatmap.getByRole('table').locator('tbody tr'),
  ).toHaveCount(1)

  const downloadPromise = page.waitForEvent('download')

  await page.getByRole('button', {
    name: 'CSV indir',
    exact: true,
  }).click()

  const download = await downloadPromise

  expect(download.suggestedFilename()).toMatch(/\.csv$/)
  expect(await download.failure()).toBeNull()

  const { readFile } = await import('node:fs/promises')
  const bytes = await readFile(await download.path())

  expect([...bytes.subarray(0, 3)])
    .toEqual([239, 187, 191])

  const lines = bytes.toString('utf8').slice(1).split(
    String.fromCharCode(13, 10),
  )

  expect(lines).toHaveLength(7)

  expect(lines[0]).toBe([
    'province_code',
    'province_name',
    'crop_code',
    'crop_name',
    'year',
    'production_tonnes',
    'production_share_pct',
    'rank',
    'value_status',
  ].map((value) => '"' + value + '"').join(','))

  const expectedRows: string[] = []

  for (let year = 2020; year <= 2025; year++) {
    const response = await request.get(
      'http://127.0.0.1:8000/api/v1/analytics/production-map',
      {
        params: {
          crop_code: pear,
          year,
        },
      },
    )

    expect(response.ok()).toBe(true)

    const annual: import(
      '../../src/lib/api/client'
    ).ApiResponse<'/api/v1/analytics/production-map'> =
      await response.json()

    const province = annual.data.find(
      (item) => item.province_code === '35',
    )

    expect(province).toBeDefined()

    expectedRows.push([
      province!.province_code,
      province!.province_name,
      annual.crop_code,
      annual.crop_name,
      annual.year,
      province!.production_tonnes,
      province!.production_share_pct,
      province!.rank,
      province!.value_status,
    ].map((value) =>
      value === null || value === undefined
        ? ''
        : '"' + String(value).replaceAll('"', '""') + '"',
    ).join(','))
  }

  expect(lines.slice(1)).toEqual(expectedRows)
})
