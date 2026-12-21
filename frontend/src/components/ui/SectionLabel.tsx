import type { PropsWithChildren } from 'react'
import styles from './SectionLabel.module.css'

export function SectionLabel({ children }: PropsWithChildren) {
  return (
    <p className={styles.eyebrow}>
      <span
        className={styles.parcelSignature}
        aria-hidden="true"
      >
        <span />
        <span />
        <span />
      </span>

      {children}
    </p>
  )
}
