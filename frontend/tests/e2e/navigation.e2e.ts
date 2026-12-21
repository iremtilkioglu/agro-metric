import { expect, test } from '@playwright/test'

const pages = [
  { name: 'Overview', path: '/tr' },
  { name: 'Map explorer', path: '/tr/harita' },
  { name: 'Production analysis', path: '/tr/uretim-analizi' },
  { name: 'Agricultural land', path: '/tr/tarim-alanlari' },
  { name: 'Methodology', path: '/tr/veri-ve-metodoloji' },
]

for (const route of pages) {
  test(`${route.name} renders successfully`, async ({ page }) => {
    const errors: string[] = []

    page.on('pageerror', (error) => {
      errors.push(error.message)
    })

    const response = await page.goto(route.path)

    expect(response?.status()).toBe(200)

    const main = page.getByRole('main')

    await expect(main).toBeVisible()
    await expect(main.getByRole('heading', { level: 1 }))
      .toBeVisible()

    await expect(page.locator('html'))
      .toHaveAttribute('lang', 'tr')

    expect(errors).toEqual([])
  })
}

test('redirects the legacy root route', async ({ page }) => {
  await page.goto('/')

  await expect(page).toHaveURL(/\/tr$/)
  await expect(page.getByRole('main')).toBeVisible()
})

test('renders the English production analysis route', async ({ page }) => {
  await page.goto('/en/production-analysis')

  await expect(page.locator('html'))
    .toHaveAttribute('lang', 'en')

  await expect(
    page.getByRole('main').getByRole('heading', { level: 1 }),
  ).toBeVisible()
})

test('preserves query parameters during legacy redirects', async ({ page }) => {
  await page.goto('/map?explorerYear=2020')

  await expect(page)
    .toHaveURL(/\/tr\/harita\?explorerYear=2020$/)
})
