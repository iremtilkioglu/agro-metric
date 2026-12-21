import { expect, test } from '@playwright/test'

test('preserves analysis filters across language changes', async ({
  page,
}) => {
  const filters = {
    productionAnalysisCategory: 'fruits',
    productionAnalysisCrop: '01.24.21.00.00.',
    productionAnalysisProvince: '35',
    productionAnalysisYearStart: '2020',
    productionAnalysisYearEnd: '2025',
  }

  await page.goto(
    '/tr/uretim-analizi?' +
    new URLSearchParams(filters).toString(),
  )

  await expect(
    page.getByRole('combobox', {
      name: 'Ana ürün',
      exact: true,
    }),
  ).toHaveValue('Armut')

  const english = page.getByRole('link', {
    name: 'English',
    exact: true,
  })

  await english.click()

  await expect.poll(() =>
    new URL(page.url()).pathname,
  ).toBe('/en/production-analysis')

  await expect(page.locator('html'))
    .toHaveAttribute('lang', 'en')

  await expect(english)
    .toHaveAttribute('aria-current', 'true')

  await expect(
    page.getByRole('main').getByRole('heading', {
      level: 1,
    }),
  ).toHaveText('Production Analysis')

  for (const [key, value] of Object.entries(filters)) {
    expect(
      new URL(page.url()).searchParams.get(key),
    ).toBe(value)
  }

  const turkish = page.getByRole('link', {
    name: 'Türkçe',
    exact: true,
  })

  await turkish.click()

  await expect.poll(() =>
    new URL(page.url()).pathname,
  ).toBe('/tr/uretim-analizi')

  await expect(page.locator('html'))
    .toHaveAttribute('lang', 'tr')

  await expect(
    page.getByRole('combobox', {
      name: 'Ana ürün',
      exact: true,
    }),
  ).toHaveValue('Armut')

  await expect(
    page.getByLabel('Coğrafi kapsam', { exact: true }),
  ).toHaveValue('35')

  await expect(
    page.getByLabel('Başlangıç yılı', { exact: true }),
  ).toHaveValue('2020')

  await expect(
    page.getByLabel('Bitiş yılı', { exact: true }),
  ).toHaveValue('2025')

  for (const [key, value] of Object.entries(filters)) {
    expect(
      new URL(page.url()).searchParams.get(key),
    ).toBe(value)
  }
})
