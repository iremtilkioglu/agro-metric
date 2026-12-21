import { NavLink, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { NAVIGATION_ITEMS } from '../../app/navigation'
import {
  DEFAULT_LANGUAGE,
  getLanguageFromPath,
  getLocalizedPath,
} from '../../app/routes'

export function PrimaryNavigation() {
  const { pathname } = useLocation()
  const { t } = useTranslation()

  const language =
    getLanguageFromPath(pathname) ?? DEFAULT_LANGUAGE

  return (
    <nav aria-label={t('navigation.primary')}>
      <ul>
        {NAVIGATION_ITEMS.map(({ page, icon: Icon }) => (
          <li key={page}>
            <NavLink
              to={getLocalizedPath(page, language)}
              end
              caseSensitive
            >
              <Icon
                size={20}
                aria-hidden="true"
                focusable="false"
              />
              <span>{t(`navigation.${page}`)}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
