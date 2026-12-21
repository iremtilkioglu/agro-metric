import type { ReactNode } from 'react'
import styles from './MethodologyReport.module.css'

interface Props {
  id: string
  number: string
  title: string
  description?: string
  children: ReactNode
}

export function MethodologySection({
  id,
  number,
  title,
  description,
  children,
}: Props) {
  return (
    <section
      id={id}
      className={styles.section}
      aria-labelledby={`${id}-heading`}
    >
      <header className={styles.sectionHeader}>
        <span
          className={styles.sectionNumber}
          aria-hidden="true"
        >
          {number}
        </span>

        <div>
          <h2 id={`${id}-heading`}>
            {title}
          </h2>

          {description && (
            <p className={styles.description}>
              {description}
            </p>
          )}
        </div>
      </header>

      <div className={styles.sectionBody}>
        {children}
      </div>
    </section>
  )
}
