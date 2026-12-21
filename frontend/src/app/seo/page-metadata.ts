import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  getLanguageFromPath,
  getLocalizedPath,
  getPageFromPath,
} from '../routes.ts'
import { normalizeSiteOrigin } from './site-origin.ts'

export function resolvePageMetadata(
  pathname: string,
  siteUrl: string | undefined,
) {
  const language =
    getLanguageFromPath(pathname) ?? DEFAULT_LANGUAGE

  const page = getPageFromPath(pathname)
  const origin = normalizeSiteOrigin(siteUrl)

  const canonical = page && origin
    ? origin + getLocalizedPath(page, language)
    : null

  const alternates = page && origin
    ? [
        ...SUPPORTED_LANGUAGES.map((lng) => ({
          language: lng,
          href: origin + getLocalizedPath(page, lng),
        })),
        {
          language: 'x-default',
          href: origin + getLocalizedPath(page, DEFAULT_LANGUAGE),
        },
      ]
    : []

  return {
    page,
    language,
    metadataKey: page ?? 'notFound',
    canonical,
    alternates,
    robots: canonical ? 'index, follow' : 'noindex, follow',
    locale: language === 'tr' ? 'tr_TR' : 'en_US',
    alternateLocale: language === 'tr' ? 'en_US' : 'tr_TR',
  }
}
