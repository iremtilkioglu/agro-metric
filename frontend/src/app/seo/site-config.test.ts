import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

async function loadConfig(value: string) {
  vi.resetModules()
  vi.stubEnv('VITE_SITE_URL', value)

  return import('./site-config')
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('site configuration security', () => {
  it('accepts a valid HTTPS origin', async () => {
    const config = await loadConfig('https://example.com/')

    expect(config.SITE_URL).toBe('https://example.com')
    expect(config.getAbsoluteUrl('/tr'))
      .toBe('https://example.com/tr')
  })

  it.each([
    '',
    'not-a-url',
    'javascript:alert(1)',
    'ftp://example.com',
    'https://user:password@example.com',
    'https://example.com/path',
    'https://example.com/?key=value',
    'https://example.com/#section',
  ])('rejects invalid site configuration: %s', async (value) => {
    const config = await loadConfig(value)

    expect(config.SITE_URL).toBeNull()
    expect(config.getAbsoluteUrl('/tr')).toBeNull()
  })

  it.each([
    'https://external.example/path',
    '//external.example/path',
    'javascript:alert(1)',
    'data:text/html,test',
    'relative/path',
    '/' + String.fromCharCode(92) + 'external.example',
  ])('rejects unsafe URL paths: %s', async (value) => {
    const config = await loadConfig('https://example.com')

    expect(config.getAbsoluteUrl(value)).toBeNull()
  })
})
