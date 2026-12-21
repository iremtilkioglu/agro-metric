type SupportedLanguage = 'tr' | 'en'

export const SUPPORTED_LANGUAGES = ['tr', 'en'] as const satisfies readonly SupportedLanguage[]

export const DEFAULT_LANGUAGE: SupportedLanguage = 'tr'

export const ROUTES = {
  overview: {
    tr: '/tr',
    en: '/en',
  },
  mapExplorer: {
    tr: '/tr/harita',
    en: '/en/map',
  },
  production: {
    tr: '/tr/uretim-analizi',
    en: '/en/production-analysis',
  },
  land: {
    tr: '/tr/tarim-alanlari',
    en: '/en/agricultural-land',
  },
  methodology: {
    tr: '/tr/veri-ve-metodoloji',
    en: '/en/data-and-methodology',
  },
} as const satisfies Record<
  string,
  Record<SupportedLanguage, string>
>

export type PageKey = keyof typeof ROUTES

export function isSupportedLanguage(
  value: string,
): value is SupportedLanguage {
  return value === 'tr' || value === 'en'
}

export function getLocalizedPath(
  page: PageKey,
  language: SupportedLanguage,
): string {
  return ROUTES[page][language]
}

export function getLanguageFromPath(
  pathname: string,
): SupportedLanguage | null {
  const segment = pathname.split('/')[1] ?? ''

  return isSupportedLanguage(segment) ? segment : null
}

export function getPageFromPath(
  pathname: string,
): PageKey | null {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/'

  const pages = Object.keys(ROUTES) as PageKey[]

  return pages.find((page) =>
    SUPPORTED_LANGUAGES.some(
      (language) => ROUTES[page][language] === normalizedPath,
    ),
  ) ?? null
}
