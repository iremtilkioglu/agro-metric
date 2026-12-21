import { describe, expect, it } from 'vitest'
import { ROUTES } from '../routes'
import { generateSitemap } from './sitemap'

const origin = 'https://example.com'

describe('multilingual sitemap', () => {
  it('does not generate a sitemap without a site origin', () => {
    expect(generateSitemap(undefined)).toBeNull()
    expect(generateSitemap('')).toBeNull()
  })

  it('rejects invalid site origins', () => {
    for (const value of [
      'javascript:alert(1)',
      'https://example.com/path',
      'https://example.com/?key=value',
      'https://user:password@example.com',
    ]) {
      expect(generateSitemap(value)).toBeNull()
    }
  })

  it('generates exactly ten canonical URLs', () => {
    const xml = generateSitemap(origin) ?? ''

    expect(xml.match(/<loc>/g)).toHaveLength(10)

    for (const routes of Object.values(ROUTES)) {
      expect(xml).toContain(`<loc>${origin}${routes.tr}</loc>`)
      expect(xml).toContain(`<loc>${origin}${routes.en}</loc>`)
    }
  })

  it('includes reciprocal language alternatives', () => {
    const xml = generateSitemap(origin) ?? ''
    const entries = xml.match(/<url>[\s\S]*?<\/url>/g) ?? []

    expect(entries).toHaveLength(10)

    for (const routes of Object.values(ROUTES)) {
      for (const language of ['tr', 'en'] as const) {
        const entry = entries.find((item) =>
          item.includes(`<loc>${origin}${routes[language]}</loc>`),
        )

        expect(entry).toContain(
          `hreflang="tr" href="${origin}${routes.tr}"`,
        )
        expect(entry).toContain(
          `hreflang="en" href="${origin}${routes.en}"`,
        )
        expect(entry).toContain(
          `hreflang="x-default" href="${origin}${routes.tr}"`,
        )
      }
    }
  })

  it('excludes filter parameters and artificial timestamps', () => {
    const xml = generateSitemap(origin) ?? ''

    expect(xml).not.toContain('year=')
    expect(xml).not.toContain('crop=')
    expect(xml).not.toContain('<lastmod>')
    expect(xml).not.toContain('<priority>')
    expect(xml).not.toContain('<changefreq>')
  })

  it('normalizes a trailing slash in the site origin', () => {
    expect(generateSitemap(origin + '/'))
      .toBe(generateSitemap(origin))
  })
})
