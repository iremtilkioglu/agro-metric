import { expect, test } from '@playwright/test'

const scenarios = [
  {
    name: 'metadata',
    endpoint: '**/api/v1/metadata/provinces*',
  },
  {
    name: 'analytics',
    endpoint: '**/api/v1/analytics/land-trend*',
  },
]

for (const scenario of scenarios) {
  test(`recovers from ${scenario.name} API failure`, async ({
    page,
  }) => {
    let failedRequests = 0

    await page.route(scenario.endpoint, async (route) => {
      failedRequests += 1

      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({
          detail: 'Service temporarily unavailable',
        }),
      })
    })

    await page.goto('/tr/tarim-alanlari')

    const alert = page.getByRole('alert').filter({
      hasText: 'Bir hata oluştu.',
    })

    await expect(alert).toBeVisible()
    expect(failedRequests).toBeGreaterThan(0)

    const retry = page.getByRole('button', {
      name: 'Tekrar dene',
      exact: true,
    })

    await expect(retry).toBeEnabled()

    await page.unroute(scenario.endpoint)

    await retry.click()

    await expect(alert).toHaveCount(0)

    await expect(
      page.getByRole('heading', {
        name: 'Yıllık tarım alanı verileri',
        exact: true,
      }),
    ).toBeVisible()

    await expect(
      page.getByRole('table', {
        name: /Türkiye/,
      }),
    ).toBeVisible()
  })
}

test('recovers from a network connection failure', async ({
  page,
}) => {
  const endpoint = '**/api/v1/metadata/years*'

  await page.route(endpoint, (route) =>
    route.abort('connectionfailed'),
  )

  await page.goto('/tr/tarim-alanlari')

  await expect(
    page.getByRole('alert').filter({
      hasText: 'Bir hata oluştu.',
    }),
  ).toBeVisible()

  await page.unroute(endpoint)

  await page.getByRole('button', {
    name: 'Tekrar dene',
    exact: true,
  }).click()

  await expect(
    page.getByRole('heading', {
      name: 'Yıllık tarım alanı verileri',
      exact: true,
    }),
  ).toBeVisible()

  await expect(page.getByRole('table')).toBeVisible()
})
