import { afterAll, beforeAll, vi } from 'vitest'

const apiOrigin = 'http://127.0.0.1:8000'
const originalFetch = globalThis.fetch.bind(globalThis)

beforeAll(() => {
  vi.stubGlobal(
    'fetch',
    (input: RequestInfo | URL, init?: RequestInit) => {
      const target =
        typeof input === 'string' && input.startsWith('/api/')
          ? new URL(input, apiOrigin)
          : input

      return originalFetch(target, init)
    },
  )
})

afterAll(() => {
  vi.unstubAllGlobals()
})
