import { Link, useLocation } from 'react-router'
import { DEFAULT_LANGUAGE, getLanguageFromPath, getLocalizedPath } from './routes'
import { useTranslation } from 'react-i18next'

export default function NotFoundPage() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const language = getLanguageFromPath(pathname) ?? DEFAULT_LANGUAGE

  return (
    <section>
      <h1>404</h1>
      <p>{t('common.notFound')}</p>
      <Link to={getLocalizedPath('overview', language)}>{t('common.backToHome')}</Link>
    </section>
  )
}
