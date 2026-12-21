import { useEffect } from 'react'
import type { PropsWithChildren } from 'react'
import { useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import {
  DEFAULT_LANGUAGE,
  getLanguageFromPath,
} from './routes'

export function LanguageSync({ children }: PropsWithChildren) {
  const { pathname } = useLocation()
  const { i18n } = useTranslation()

  const language =
    getLanguageFromPath(pathname) ?? DEFAULT_LANGUAGE

  useEffect(() => {
    if (i18n.language !== language) {
      void i18n.changeLanguage(language)
    }
  }, [i18n, language])

  if (i18n.language !== language) {
    return null
  }

  return children
}
