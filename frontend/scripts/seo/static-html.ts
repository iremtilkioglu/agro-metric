import {
  ROUTES,
  type PageKey,
} from '../../src/app/routes.ts'
import { generateStructuredData } from '../../src/app/seo/structured-data.ts'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { resolvePageMetadata } from '../../src/app/seo/page-metadata.ts'

type SeoTranslations = Record<
  string,
  { title: string; description: string }
>

type FallbackTranslations = {
  notice: string
  about: string
  scope: string
  sources: string
  limitations: string
  navigation: string
  references: string
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function generateFallbackContent(
  metadata: ReturnType<typeof resolvePageMetadata>,
  translations: {
    seo: SeoTranslations
    noscript: FallbackTranslations
  },
): string {
  const fallback = translations.noscript
  const current = translations.seo[metadata.metadataKey]

  const links = (Object.keys(ROUTES) as PageKey[])
    .map((page) => {
      const href = ROUTES[page][metadata.language]
      const label = translations.seo[page].title

      return `<li><a href="${escapeHtml(href)}">${escapeHtml(label)}</a></li>`
    })
    .join('')

  const details = metadata.page
    ? `<section>
        <h2>${escapeHtml(fallback.about)}</h2>
        <p>${escapeHtml(fallback.scope)}</p>
        <p>${escapeHtml(fallback.sources)}</p>
        <p>${escapeHtml(fallback.limitations)}</p>
        <h2>${escapeHtml(fallback.references)}</h2>
        <ul>
          <li><a href="https://biruni.tuik.gov.tr/medas/">TÜİK MEDAS</a></li>
          <li><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></li>
        </ul>
      </section>`
    : ''

  return `<noscript>
    <main>
      <h1>${escapeHtml(current.title)}</h1>
      <p>${escapeHtml(current.description)}</p>
      <p>${escapeHtml(fallback.notice)}</p>
      ${details}
      <nav aria-label="${escapeHtml(fallback.navigation)}">
        <h2>${escapeHtml(fallback.navigation)}</h2>
        <ul>${links}</ul>
      </nav>
    </main>
  </noscript>`
}

export function generateStaticHtml(
  template: string,
  pathname: string,
  siteUrl: string | undefined,
): string {
  const metadata = resolvePageMetadata(pathname, siteUrl)

  const translations = JSON.parse(
    readFileSync(
      resolve(
        process.cwd(),
        `src/app/i18n/locales/${metadata.language}.json`,
      ),
      'utf8',
    ),
  ) as {
    seo: SeoTranslations
    noscript: FallbackTranslations
  }

  const translation = translations.seo[metadata.metadataKey]

  if (!translation) {
    throw new Error(`Missing SEO translation: ${pathname}`)
  }

  const title = `${translation.title} | Agro Metric`
  const description = translation.description

  const tags: string[] = []

  function meta(
    attribute: 'name' | 'property',
    key: string,
    value: string,
  ) {
    tags.push(
      `<meta data-static-seo ${attribute}="${key}" content="${escapeHtml(value)}" />`,
    )
  }

  tags.push(
    `<title data-static-seo>${escapeHtml(title)}</title>`,
  )

  meta('name', 'description', description)
  meta('name', 'robots', metadata.robots)

  if (metadata.canonical) {
    tags.push(
      `<link data-static-seo rel="canonical" href="${escapeHtml(metadata.canonical)}" />`,
    )
  }

  for (const alternate of metadata.alternates) {
    tags.push(
      `<link data-static-seo rel="alternate" hreflang="${alternate.language}" href="${escapeHtml(alternate.href)}" />`,
    )
  }

  if (metadata.page) {
    meta('property', 'og:type', 'website')
    meta('property', 'og:site_name', 'Agro Metric')
    meta('property', 'og:title', title)
    meta('property', 'og:description', description)
    meta('property', 'og:locale', metadata.locale)
    meta('property', 'og:locale:alternate', metadata.alternateLocale)

    if (metadata.canonical) {
      meta('property', 'og:url', metadata.canonical)
    }

    meta('name', 'twitter:card', 'summary')
    meta('name', 'twitter:title', title)
    meta('name', 'twitter:description', description)
  }

  const structuredData = generateStructuredData(
    pathname,
    siteUrl,
    description,
  )

  if (structuredData) {
    tags.push(
      `<script data-static-seo type="application/ld+json">${structuredData}</script>`,
    )
  }

  if (!template.includes('</head>')) {
    throw new Error('HTML template has no closing head tag')
  }

  if (!template.includes('</body>')) {
    throw new Error('HTML template has no closing body tag')
  }

  const fallback = generateFallbackContent(
    metadata,
    translations,
  )

  return template
    .replace('</body>', () => fallback + '</body>')
    .replace('<html lang="tr"', `<html lang="${metadata.language}"`)
    .replace(
      '</head>',
      tags.join(String.fromCharCode(10))
        + String.fromCharCode(10)
        + '</head>',
    )
}
