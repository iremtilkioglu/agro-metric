import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import {
  Database,
  ShieldCheck,
  MapPinned,
  Calculator,
  ArrowUpRight,
} from 'lucide-react'
import { SectionLabel } from '../../../components/ui/SectionLabel'
import { getLocalizedPath } from '../../../app/routes'
import styles from './DataTransparency.module.css'

const principles = [
  { key: 'source', Icon: Database },
  { key: 'integrity', Icon: ShieldCheck },
  { key: 'geography', Icon: MapPinned },
  { key: 'calculation', Icon: Calculator },
] as const

export function DataTransparency() {
  const { t, i18n } = useTranslation()
  const language = i18n.language === 'en' ? 'en' : 'tr'

  return (
    <section
      className={styles.section}
      aria-labelledby="transparency-heading"
    >
      <header className={styles.header}>
        <div className={styles.heading}>
          <SectionLabel>
            {t('transparency.eyebrow')}
          </SectionLabel>

          <h2 id="transparency-heading">
            {t('transparency.title')}
          </h2>
        </div>

        <p className={styles.intro}>
          {t('transparency.description')}
        </p>
      </header>

      <ul className={styles.principles}>
        {principles.map(({ key, Icon }) => (
          <li key={key} className={styles.principle}>
            <span className={styles.icon}>
              <Icon size={26} aria-hidden="true" />
            </span>

            <h3>{t(`transparency.${key}.title`)}</h3>

            <p>
              {t(`transparency.${key}.description`)}
            </p>
          </li>
        ))}
      </ul>

      <div className={styles.bottom}>
        <p>{t('transparency.disclaimer')}</p>

        <Link
          className={styles.link}
          to={getLocalizedPath('methodology', language)}
        >
          {t('transparency.link')}
          <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
