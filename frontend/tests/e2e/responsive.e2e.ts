import { expect, test } from '@playwright/test'

const routes = [
  { name: 'Genel Bakış', path: '/tr' },
  { name: 'Harita Keşfi', path: '/tr/harita' },
  { name: 'Üretim Analizi', path: '/tr/uretim-analizi' },
  { name: 'Tarım Alanları', path: '/tr/tarim-alanlari' },
  { name: 'Veri ve Metodoloji', path: '/tr/veri-ve-metodoloji' },
]

for (const width of [390, 320]) {
  test(`supports mobile navigation at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width,
      height: 844,
    })

    await page.goto('/tr')

    const navigation = page.getByRole('navigation', {
      name: 'Ana navigasyon',
      exact: true,
    })

    await expect(navigation).toBeVisible()
    await expect(navigation.getByRole('link')).toHaveCount(5)

    for (const route of routes) {
      const link = navigation.getByRole('link', {
        name: route.name,
        exact: true,
      })

      await expect(link).toBeVisible()
      await link.click()

      await expect.poll(() =>
        new URL(page.url()).pathname,
      ).toBe(route.path)

      await expect(link).toHaveAttribute(
        'aria-current',
        'page',
      )

      await expect(
        page.getByRole('main').getByRole('heading', {
          level: 1,
        }),
      ).toBeVisible()

      if (route.path === '/tr/uretim-analizi') {
        await expect(
          page.getByRole('table', {
            name: /İllere göre üretim yoğunluğu/,
          }),
        ).toBeVisible()
      }

      if (route.path === '/tr/tarim-alanlari') {
        await expect(
          page.getByRole('heading', {
            name: 'Yıllık tarım alanı verileri',
          }),
        ).toBeVisible()
      }

      await expect.poll(async () =>
        page.evaluate(() =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
        ),
        {
          message: `Horizontal overflow: ${route.path} at ${width}px`,
        },
      ).toBeLessThanOrEqual(1)
    }
  })
}
