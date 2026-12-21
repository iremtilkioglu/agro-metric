import { Link, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Sprout, ArrowUpRight } from 'lucide-react'
import {
  DEFAULT_LANGUAGE,
  getLanguageFromPath,
  getLocalizedPath,
} from '../app/routes'
import styles from './AppFooter.module.css'

const pages = [
  'overview',
  'mapExplorer',
  'production',
  'land',
] as const

export function AppFooter() {
  const { t } = useTranslation()
  const { pathname } = useLocation()

  const language =
    getLanguageFromPath(pathname) ?? DEFAULT_LANGUAGE

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.content}>
          <div className={styles.identity}>
            <Link
              className={styles.brand}
              to={getLocalizedPath('overview', language)}
            >
              <span className={styles.brandMark}>
                <Sprout size={28} aria-hidden="true" />
              </span>
              <span>Agro Metric</span>
            </Link>

            <p className={styles.tagline}>
              {t('footer.tagline')}
            </p>

            <p className={styles.description}>
              {t('footer.description')}
            </p>
          </div>

          <nav
            className={styles.navigation}
            aria-label={t('footer.navigationLabel')}
          >
            <div className={styles.group}>
              <h2>{t('footer.explore')}</h2>

              <ul>
                {pages.map((page) => (
                  <li key={page}>
                    <Link
                      to={getLocalizedPath(page, language)}
                    >
                      {t(`footer.pages.${page}`)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.group}>
              <h2>{t('footer.resources')}</h2>

              <ul>
                <li>
                  <Link
                    to={getLocalizedPath('methodology', language)}
                  >
                    {t('footer.pages.methodology')}
                  </Link>
                </li>

                <li>
                  <a href="https://data.tuik.gov.tr/">
                    {t('footer.turkstat')}
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                </li>

                <li>
                  <a href="https://www.openstreetmap.org/copyright">
                    OpenStreetMap
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        <div className={styles.bottom}>
          <p>© {new Date().getFullYear()} Agro Metric</p>

          <p className={styles.period}>
            {t('footer.period')} / 2016 — 2025
          </p>
        </div>
      </div>
    </footer>
  )
}
