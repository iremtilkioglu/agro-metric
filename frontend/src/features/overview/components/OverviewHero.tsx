import { ArrowDownRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ParcelArtwork } from './ParcelArtwork'
import styles from './OverviewHero.module.css'

export function OverviewHero() {
  const { t } = useTranslation()

  return (
    <header
      className={styles.hero}
      aria-labelledby="overview-hero-title"
    >
      <ParcelArtwork />

      <div className={styles.overlay} aria-hidden="true" />

      <div className={styles.content}>
        <p className={styles.eyebrow}>
          {t('overview.hero.eyebrow')}
        </p>

        <h1 id="overview-hero-title">
          {t('overview.hero.titleFirst')}
          <span>{t('overview.hero.titleSecond')}</span>
        </h1>

        <p className={styles.description}>
          {t('overview.hero.description')}
        </p>

        <a
          className={styles.action}
          href="#production-analysis"
        >
          {t('overview.hero.action')}
          <ArrowDownRight size={20} aria-hidden="true" />
        </a>

        <p className={styles.signature}>
          {t('overview.hero.signature')}
        </p>
      </div>
    </header>
  )
}
