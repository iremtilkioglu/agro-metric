import {
  DEFAULT_LANGUAGE,
  ROUTES,
  SUPPORTED_LANGUAGES,
} from '../routes.ts'

import { normalizeSiteOrigin } from './site-origin.ts'

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

export function generateSitemap(
  siteUrl: string | undefined,
): string | null {
  const origin = normalizeSiteOrigin(siteUrl)

  if (!origin) {
    return null
  }

  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '  xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ]

  for (const routes of Object.values(ROUTES)) {
    for (const language of SUPPORTED_LANGUAGES) {
      lines.push('  <url>')
      lines.push(
        `    <loc>${escapeXml(origin + routes[language])}</loc>`,
      )

      for (const alternate of SUPPORTED_LANGUAGES) {
        lines.push(
          `    <xhtml:link rel="alternate" hreflang="${alternate}" href="${escapeXml(origin + routes[alternate])}" />`,
        )
      }

      lines.push(
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(origin + routes[DEFAULT_LANGUAGE])}" />`,
      )

      lines.push('  </url>')
    }
  }

  lines.push('</urlset>')

  return lines.join(String.fromCharCode(10))
    + String.fromCharCode(10)
}
