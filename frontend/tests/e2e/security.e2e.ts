import { expect, test } from '@playwright/test'

test('handles malicious analysis URL parameters safely', async ({
  page,
}) => {
  const payload =
    '<img src=x onerror="window.__agroXss=true">'

  const pageErrors: string[] = []
  const dialogs: string[] = []

  page.on('pageerror', (error) => {
    pageErrors.push(error.message)
  })

  page.on('dialog', async (dialog) => {
    dialogs.push(dialog.message())
    await dialog.dismiss()
  })

  const params = new URLSearchParams({
    productionAnalysisCategory: payload,
    productionAnalysisCrop: payload,
    productionAnalysisProvince: payload,
    productionAnalysisYearStart: payload,
    productionAnalysisYearEnd: payload,
    productionAnalysisComparisonCrop: payload,
  })

  await page.goto(
    '/tr/uretim-analizi?' + params.toString(),
  )

  const metadataResponse = await page.request.get(
    'http://127.0.0.1:8000/api/v1/metadata/crops',
  )

  expect(metadataResponse.status()).toBe(200)

  const crops = await metadataResponse.json() as
    import('../../src/lib/api/client').ApiResponse<
      '/api/v1/metadata/crops'
    >

  expect(crops.length).toBeGreaterThan(0)

  const validCropNames = crops.map((crop) => crop.crop_name)

  const cropInput = page.getByRole('combobox', {
    name: 'Ana ürün',
    exact: true,
  })

  await expect.poll(async () =>
    validCropNames.includes(await cropInput.inputValue()),
  ).toBe(true)

  await expect(
    page.getByRole('table', {
      name: /İllere göre üretim yoğunluğu/,
    }),
  ).toBeVisible()

  await expect(
    page.locator('img[onerror]'),
  ).toHaveCount(0)

  expect(await page.evaluate(() =>
    Reflect.get(window, '__agroXss'),
  )).toBeUndefined()

  expect(dialogs).toEqual([])
  expect(pageErrors).toEqual([])
})

test('rejects SQL-like crop parameters without changing data', async ({
  request,
}) => {
  const endpoint =
    'http://127.0.0.1:8000/api/v1/analytics/production-map'

  const validParams = {
    crop_code: '01.24.21.00.00.',
    year: '2025',
  }

  const before = await request.get(endpoint, {
    params: validParams,
  })

  expect(before.status()).toBe(200)

  const baseline = await before.json()

  const invalid = await request.get(endpoint, {
    params: {
      crop_code: "' OR '1'='1",
      year: '2025',
    },
  })

  expect(invalid.status()).toBe(404)

  const after = await request.get(endpoint, {
    params: validParams,
  })

  expect(after.status()).toBe(200)
  expect(await after.json()).toEqual(baseline)
})

const expectedSecurityHeaders = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy':
    'camera=(), microphone=(), geolocation=()',
}

test('serves security headers for frontend documents', async ({
  page,
}) => {
  const response = await page.goto('/tr')

  expect(response?.status()).toBe(200)
  expect(response?.headers()).toMatchObject(
    expectedSecurityHeaders,
  )
})

test('preserves security headers through the API proxy', async ({
  request,
}) => {
  const response = await request.get('/api/v1/health')

  expect(response.status()).toBe(200)
  expect(response.headers()).toMatchObject(
    expectedSecurityHeaders,
  )
})
