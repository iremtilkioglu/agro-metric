import { resolvePageMetadata } from './page-metadata.ts'
import { normalizeSiteOrigin } from './site-origin.ts'
import { ROUTES } from '../routes.ts'

export function generateStructuredData(
  pathname: string,
  siteUrl: string | undefined,
  description: string,
): string | null {
  const metadata = resolvePageMetadata(pathname, siteUrl)
  const origin = normalizeSiteOrigin(siteUrl)

  if (!origin || !metadata.page || !metadata.canonical) {
    return null
  }

  const language = metadata.language
  const isTurkish = language === 'tr'
  const websiteId = origin + '/#website'
  const applicationId = origin + '/#application'

  const graph: Record<string, unknown>[] = []

  if (metadata.page === 'overview') {
    graph.push({
      '@type': 'WebSite',
      '@id': websiteId,
      name: 'Agro Metric',
      url: origin + ROUTES.overview.tr,
      inLanguage: ['tr', 'en'],
    })

    graph.push({
      '@type': 'WebApplication',
      '@id': applicationId,
      name: 'Agro Metric',
      url: metadata.canonical,
      description,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript',
      inLanguage: language,
      isPartOf: { '@id': websiteId },
    })
  }

  if (metadata.page === 'methodology') {
    graph.push({
      '@type': 'Dataset',
      '@id': origin + '/#agricultural-dataset',
      name: isTurkish
        ? 'Türkiye Tarımsal Veri Koleksiyonu'
        : 'Türkiye Agricultural Data Collection',
      description: isTurkish
        ? '2016–2025 döneminde Türkiye genelinde 81 ili kapsayan, TÜİK tarımsal istatistiklerinden derlenen üretim ve tarım alanı veri koleksiyonu.'
        : 'A collection of agricultural production and land statistics compiled from TÜİK data, covering all 81 provinces of Türkiye from 2016 to 2025.',
      url: metadata.canonical,
      temporalCoverage: '2016/2025',
      spatialCoverage: {
        '@type': 'Country',
        name: 'Türkiye',
      },
      inLanguage: language,
      isBasedOn: {
        '@type': 'Dataset',
        name: 'TÜİK MEDAS',
        url: 'https://biruni.tuik.gov.tr/medas/',
      },
      keywords: isTurkish
        ? ['Tarım', 'Bitkisel üretim', 'Tarım alanları']
        : ['Agriculture', 'Crop production', 'Agricultural land'],
    })
  }

  if (graph.length === 0) {
    return null
  }

  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graph,
  }).replaceAll('<', String.fromCharCode(92) + 'u003c')
}
