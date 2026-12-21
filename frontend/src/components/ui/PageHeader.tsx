import { MapPinned, ChartNoAxesCombined, Sprout, BookOpen } from 'lucide-react'
import { SectionLabel } from './SectionLabel'
import styles from './PageHeader.module.css'

const illustrations = {
  geography: MapPinned,
  production: ChartNoAxesCombined,
  land: Sprout,
  methodology: BookOpen,
} as const

interface PageHeaderProps {
  eyebrow: string
  title: string
  description: string
  variant: keyof typeof illustrations
}

export function PageHeader({
  eyebrow,
  title,
  description,
  variant,
}: PageHeaderProps) {
  const Illustration = illustrations[variant]

  return (
    <header
      className={styles.header}
      data-variant={variant}
    >
      <div className={styles.content}>
        <SectionLabel>{eyebrow}</SectionLabel>

        <h1>{title}</h1>

        <p className={styles.description}>
          {description}
        </p>
      </div>

      <div
        className={styles.illustration}
        aria-hidden="true"
      >
        <Illustration
          size={64}
          strokeWidth={1}
          focusable="false"
        />
      </div>
    </header>
  )
}
