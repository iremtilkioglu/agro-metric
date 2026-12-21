import { expect, test } from '@playwright/test'

test.use({
  viewport: {
    width: 390,
    height: 844,
  },
})

const geometryPath = '/api/v1/spatial/provinces'

test('defers geometry loading until the analysis area is approached', async ({
  page,
}) => {
  let geometryRequests = 0
  let successfulGeometryResponses = 0

  page.on('requestfinished', async (request) => {
    if (new URL(request.url()).pathname !== geometryPath) {
      return
    }

    const response = await request.response()

    if (response?.ok()) {
      successfulGeometryResponses += 1
    }
  })

  page.on('request', (request) => {
    if (new URL(request.url()).pathname === geometryPath) {
      geometryRequests += 1
    }
  })

  await page.goto('/tr')

  await expect(
    page.getByRole('main').getByRole('heading', { level: 1 }),
  ).toBeVisible()

  await page.waitForLoadState('networkidle')

  expect(geometryRequests).toBe(0)

  const geometryResponse = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === geometryPath &&
      response.ok(),
  )

  await page.evaluate(async () => {
    const step = Math.floor(window.innerHeight / 2)

    while (
      window.scrollY + window.innerHeight <
      document.documentElement.scrollHeight - 2
    ) {
      window.scrollBy(0, step)

      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 100)
      })
    }
  })

  await geometryResponse

  await expect.poll(
    () => successfulGeometryResponses,
  ).toBe(1)

  await expect(page.locator('.maplibregl-canvas').first())
    .toBeVisible()

  await page.evaluate(() => window.scrollTo(0, 0))

  await expect(page.locator('.maplibregl-canvas').first())
    .toBeAttached()

  await expect.poll(
    () => successfulGeometryResponses,
  ).toBe(1)
})

test('preserves the direct analysis section link and URL filters', async ({
  page,
}) => {
  await page.goto('/tr?year=2020#production-analysis')

  const section = page.locator('#production-analysis')

  await expect(section).toBeAttached()

  await section.scrollIntoViewIfNeeded()

  await expect(
    section.getByRole('heading', { level: 2 }).first(),
  ).toBeVisible()

  await expect(page).toHaveURL(
    /\/tr\?year=2020#production-analysis$/,
  )
})

test('loads analysis content without IntersectionObserver support', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'IntersectionObserver', {
      configurable: true,
      value: undefined,
    })
  })

  await page.goto('/tr')

  await expect(
    page.locator('#production-analysis')
      .getByRole('heading', { level: 2 })
      .first(),
  ).toBeAttached()
})

test('activates deferred content using the keyboard', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() { return [] }
    } as unknown as typeof IntersectionObserver
  })

  await page.goto('/tr')

  const section = page.locator('#production-analysis')
  const button = section.getByRole('button', {
    name: 'Üretim analizini yükle',
    exact: true,
  })

  await expect(button).toBeVisible()
  await expect(section.getByRole('heading', { level: 2 }))
    .toHaveCount(0)

  await button.focus()
  await expect(button).toBeFocused()

  await page.keyboard.press('Enter')

  await expect(button).toHaveCount(0)
  await expect(section.getByRole('heading', { level: 2 }).first())
    .toBeVisible()

  await expect(section.getByRole('group', {
    name: 'Üretim analizini yükle',
    exact: true,
  })).toBeFocused()
})

test('preserves keyboard focus during automatic activation', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const callbacks = new Map<Element, () => void>()

    window.IntersectionObserver = class {
      private target?: Element

      private callback: IntersectionObserverCallback

      constructor(callback: IntersectionObserverCallback) {
        this.callback = callback
      }

      observe(target: Element) {
        this.target = target
        callbacks.set(target, () => {
          this.callback(
            [{ target, isIntersecting: true } as IntersectionObserverEntry],
            this as unknown as IntersectionObserver,
          )
        })
      }

      unobserve(target: Element) {
        callbacks.delete(target)
      }

      disconnect() {
        if (this.target) callbacks.delete(this.target)
      }

      takeRecords() { return [] }
    } as unknown as typeof IntersectionObserver

    document.addEventListener('test:activate-production', () => {
      const target = document.querySelector(
        '#production-analysis > [role="group"]',
      )

      if (target) callbacks.get(target)?.()
    })
  })

  await page.goto('/tr')

  const section = page.locator('#production-analysis')
  const button = section.getByRole('button', {
    name: 'Üretim analizini yükle',
    exact: true,
  })

  await button.focus()
  await expect(button).toBeFocused()

  await page.evaluate(() => {
    document.dispatchEvent(new Event('test:activate-production'))
  })

  await expect(button).toHaveCount(0)
  await expect(section.getByRole('group', {
    name: 'Üretim analizini yükle',
    exact: true,
  })).toBeFocused()
})

test('provides localized deferred activation controls', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() { return [] }
    } as unknown as typeof IntersectionObserver
  })

  await page.goto('/en')

  for (const name of [
    'Load production analysis',
    'Load production map',
    'Load production trend',
    'Load province rankings',
  ]) {
    await expect(page.getByRole('button', {
      name,
      exact: true,
    })).toBeVisible()
  }
})
