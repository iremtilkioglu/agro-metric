import type { PropsWithChildren } from 'react'
import styles from './PageLayout.module.css'

export function PageLayout({ children }: PropsWithChildren) {
  return (
    <div className={styles.page}>
      {children}
    </div>
  )
}
