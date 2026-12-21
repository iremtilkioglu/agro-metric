import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import tr from './locales/tr.json'
import en from './locales/en.json'

export type SupportedLanguage = 'tr' | 'en'

const LANGUAGE_KEY = 'agro-metric.language'

function getInitialLanguage(): SupportedLanguage {
  const segment = window.location.pathname.split('/')[1]

  if (segment === 'tr' || segment === 'en') {
    return segment
  }

  try {
    return localStorage.getItem(LANGUAGE_KEY) === 'en' ? 'en' : 'tr'
  } catch {
    return 'tr'
  }
}

function syncLanguage(language: string) {
  const supportedLanguage = language === 'en' ? 'en' : 'tr'

  document.documentElement.lang = supportedLanguage

  try {
    localStorage.setItem(LANGUAGE_KEY, supportedLanguage)
  } catch {
    // Language switching remains available without storage.
  }
}

const initialLanguage = getInitialLanguage()

syncLanguage(initialLanguage)

i18n.on('languageChanged', syncLanguage)

void i18n.use(initReactI18next).init({
  resources: {
    tr: { translation: tr },
    en: { translation: en },
  },
  lng: initialLanguage,
  fallbackLng: 'tr',
  supportedLngs: ['tr', 'en'],
  interpolation: {
    escapeValue: false,
  },
})

export default i18n
