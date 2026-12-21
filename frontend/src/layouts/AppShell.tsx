import type { PropsWithChildren } from 'react'
import { Link, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Sprout } from 'lucide-react'
import { PrimaryNavigation } from '../components/navigation/PrimaryNavigation'
import { LanguageSwitcher } from '../components/navigation/LanguageSwitcher'
import {
  DEFAULT_LANGUAGE,
  getLanguageFromPath,
  getPageFromPath,
  getLocalizedPath,
} from '../app/routes'
import { AppFooter } from './AppFooter'
import styles from './AppShell.module.css'

export function AppShell({ children }: PropsWithChildren) {
  const { pathname } = useLocation()
  const { t } = useTranslation()

  const language =
    getLanguageFromPath(pathname) ?? DEFAULT_LANGUAGE

  const page = getPageFromPath(pathname)
  const isFullWidth =
    page === 'overview' || page === 'mapExplorer'

  return (
    <div className={styles.shell}>
      <a
        className={styles.skipLink}
        href="#main-content"
      >
        {t('navigation.skipToContent')}
      </a>

      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link
            className={styles.brand}
            to={getLocalizedPath('overview', language)}
          >
            <span className={styles.brandMark}>
              <Sprout
                size={23}
                aria-hidden="true"
                focusable="false"
              />
            </span>
            <span>Agro Metric</span>
          </Link>

          <div className={styles.navigation}>
            <PrimaryNavigation />
          </div>

          <div className={styles.language}>
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className={
          isFullWidth
            ? `${styles.main} ${styles.mainFullWidth}`
            : styles.main
        }
        tabIndex={-1}
      >
        {children}
      </main>

      <AppFooter />
    </div>
  )
}
