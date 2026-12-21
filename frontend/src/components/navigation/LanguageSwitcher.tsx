import { Link, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  getLanguageFromPath,
  getLocalizedPath,
  getPageFromPath,
} from '../../app/routes'
import type { SupportedLanguage } from '../../app/i18n'

const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  tr: 'Türkçe',
  en: 'English',
}

export function LanguageSwitcher() {
  const { pathname, search, hash } = useLocation()
  const { t } = useTranslation()

  const language =
    getLanguageFromPath(pathname) ?? DEFAULT_LANGUAGE

  const page = getPageFromPath(pathname) ?? 'overview'

  return (
    <nav aria-label={t('common.language')}>
      {SUPPORTED_LANGUAGES.map((lng) => (
        <Link
          key={lng}
          to={{
            pathname: getLocalizedPath(page, lng),
            search,
            hash,
          }}
          lang={lng}
          hrefLang={lng}
          aria-label={LANGUAGE_NAMES[lng]}
          aria-current={lng === language ? 'true' : undefined}
        >
          {lng.toUpperCase()}
        </Link>
      ))}
    </nav>
  )
}
