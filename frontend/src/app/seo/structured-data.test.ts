import { describe, expect, it } from 'vitest'
import { generateStructuredData } from './structured-data'

const origin = 'https://example.com'
const description = 'Agricultural analytics platform'

describe('generateStructuredData', () => {
  it.each([undefined, '', 'invalid-url'])(
    'does not generate structured data without a valid origin: %s',
    (siteUrl) => {
      expect(
        generateStructuredData('/tr', siteUrl, description),
      ).toBeNull()
    },
  )

  it('does not generate structured data for unknown routes', () => {
    expect(
      generateStructuredData('/en/unknown', origin, description),
    ).toBeNull()
  })

  it.each(['/tr', '/en'])(
    'describes the website and application on %s',
    (pathname) => {
      const result = JSON.parse(
        generateStructuredData(pathname, origin, description)!,
      )

      expect(result['@context']).toBe('https://schema.org')
      expect(result['@graph']).toHaveLength(2)

      const [website, application] = result['@graph']

      expect(website['@type']).toBe('WebSite')
      expect(website.inLanguage).toEqual(['tr', 'en'])
      expect(application['@type']).toBe('WebApplication')
      expect(application.url).toBe(origin + pathname)
      expect(application.description).toBe(description)
      expect(application.isPartOf['@id']).toBe(website['@id'])
    },
  )

  it.each([
    ['/tr/veri-ve-metodoloji', 'tr'],
    ['/en/data-and-methodology', 'en'],
  ])('describes the dataset on %s', (pathname, language) => {
    const result = JSON.parse(
      generateStructuredData(pathname, origin, description)!,
    )

    const [dataset] = result['@graph']

    expect(dataset['@type']).toBe('Dataset')
    expect(dataset.inLanguage).toBe(language)
    expect(dataset.temporalCoverage).toBe('2016/2025')
    expect(dataset.spatialCoverage.name).toBe('Türkiye')
    expect(dataset.isBasedOn.name).toBe('TÜİK MEDAS')
    expect(dataset.url).toBe(origin + pathname)

    expect(dataset).not.toHaveProperty('license')
    expect(dataset).not.toHaveProperty('distribution')
  })

  it.each([
    '/tr/harita',
    '/en/production-analysis',
    '/tr/tarim-alanlari',
  ])('does not add unrelated structured data to %s', (pathname) => {
    expect(
      generateStructuredData(pathname, origin, description),
    ).toBeNull()
  })

  it('escapes script-closing characters safely', () => {
    const unsafe = '</script><script>alert(1)</script>'
    const result = generateStructuredData('/tr', origin, unsafe)!

    expect(result).not.toContain('<')
    expect(
      JSON.parse(result)['@graph'][1].description,
    ).toBe(unsafe)
  })
})
