import { useTranslation } from 'react-i18next'
import {
  FileSpreadsheet,
  Workflow,
  Database,
  Server,
  ChartNoAxesCombined,
  ArrowDown,
  ExternalLink,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { MethodologySection } from './MethodologySection'
import styles from './MethodologyReport.module.css'

const sections = [
  'inventory',
  'sources',
  'pipeline',
  'quality',
  'calculations',
  'spatial',
  'limitations',
] as const

const pipeline = [
  { key: 'source', Icon: FileSpreadsheet },
  { key: 'etl', Icon: Workflow },
  { key: 'database', Icon: Database },
  { key: 'api', Icon: Server },
  { key: 'frontend', Icon: ChartNoAxesCombined },
] as const

const statuses = [
  { key: 'REPORTED', example: '1250' },
  { key: 'ZERO', example: '0' },
  { key: 'MISSING', example: '—' },
  { key: 'ABSENT', example: '··' },
] as const

const calculations = [
  'coverage',
  'production',
  'share',
  'annualChange',
  'absoluteChange',
  'periodChange',
  'land',
  'index',
  'ranking',
] as const

interface Props {
  inventory: ReactNode
  coverage: ReactNode
}

export function MethodologyReport({
  inventory,
  coverage,
}: Props) {
  const { t } = useTranslation()
  const base = 'methodology.report'

  const sectionProps = (
    key: typeof sections[number],
  ) => ({
    id: `methodology-${key}`,
    number: String(
      sections.indexOf(key) + 1,
    ).padStart(2, '0'),
    title: t(`${base}.sections.${key}.title`),
    description: t(
      `${base}.sections.${key}.description`,
    ),
  })

  return (
    <div className={styles.report}>
      <nav
        className={styles.contents}
        aria-label={t(`${base}.contents`)}
      >
        <p className={styles.contentsTitle}>
          {t(`${base}.contents`)}
        </p>

        <ol>
          {sections.map((key, index) => (
            <li key={key}>
              <a href={`#methodology-${key}`}>
                <span aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                {t(`${base}.sections.${key}.title`)}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className={styles.article}>
        <MethodologySection
          {...sectionProps('inventory')}
        >
          {inventory}
          <p>{t(`${base}.inventory.note`)}</p>
        </MethodologySection>

        <MethodologySection
          {...sectionProps('sources')}
        >
          <div className={styles.sourceGrid}>
            <article className={styles.source}>
              <FileSpreadsheet
                size={28}
                aria-hidden="true"
              />

              <h3>TÜİK</h3>
              <p>{t(`${base}.sources.tuik`)}</p>

              <a
                href="https://data.tuik.gov.tr/"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t(`${base}.sources.visit`)}
                <ExternalLink
                  size={16}
                  aria-hidden="true"
                />
              </a>
            </article>

            <article className={styles.source}>
              <Database
                size={28}
                aria-hidden="true"
              />

              <h3>OpenStreetMap</h3>
              <p>{t(`${base}.sources.osm`)}</p>

              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t(`${base}.sources.license`)}
                <ExternalLink
                  size={16}
                  aria-hidden="true"
                />
              </a>
            </article>
          </div>

          <p className={styles.note}>
            {t(`${base}.sources.disclaimer`)}
          </p>
        </MethodologySection>

        <MethodologySection
          {...sectionProps('pipeline')}
        >
          <ol className={styles.pipeline}>
            {pipeline.map(({ key, Icon }, index) => (
              <li key={key}>
                <div className={styles.pipelineStep}>
                  <div className={styles.pipelineIcon}>
                    <Icon size={24} aria-hidden="true" />
                  </div>

                  <div>
                    <h3>
                      {t(`${base}.pipeline.${key}.title`)}
                    </h3>
                    <p>
                      {t(`${base}.pipeline.${key}.description`)}
                    </p>
                  </div>
                </div>

                {index < pipeline.length - 1 && (
                  <ArrowDown
                    className={styles.pipelineArrow}
                    size={20}
                    aria-hidden="true"
                  />
                )}
              </li>
            ))}
          </ol>
        </MethodologySection>

        <MethodologySection
          {...sectionProps('quality')}
        >
          {coverage}

          <div className={styles.statusGrid}>
            {statuses.map(({ key, example }) => (
              <article
                key={key}
                className={styles.statusCard}
                data-status={key}
              >
                <div className={styles.statusExample}>
                  {example}
                </div>

                <code>{key}</code>

                <h3>
                  {t(`${base}.quality.${key}.title`)}
                </h3>

                <p>
                  {t(`${base}.quality.${key}.description`)}
                </p>
              </article>
            ))}
          </div>

          <p className={styles.note}>
            {t(`${base}.quality.note`)}
          </p>
        </MethodologySection>

        <MethodologySection
          {...sectionProps('calculations')}
        >
          <div className={styles.calculations}>
            {calculations.map((key) => (
              <details
                key={key}
                className={styles.calculation}
              >
                <summary>
                  {t(`${base}.calculations.${key}.title`)}
                </summary>

                <div className={styles.calculationBody}>
                  <p className={styles.formula}>
                    {t(`${base}.calculations.${key}.formula`)}
                  </p>

                  <p>
                    {t(`${base}.calculations.${key}.description`)}
                  </p>
                </div>
              </details>
            ))}
          </div>
        </MethodologySection>

        <MethodologySection
          {...sectionProps('spatial')}
        >
          <div className={styles.spatialGrid}>
            {[
              'geometry',
              'integration',
              'classification',
              'extrusion',
            ].map((key) => (
              <article
                key={key}
                className={styles.spatialCard}
              >
                <h3>
                  {t(`${base}.spatial.${key}.title`)}
                </h3>

                <p>
                  {t(`${base}.spatial.${key}.description`)}
                </p>
              </article>
            ))}
          </div>
        </MethodologySection>

        <MethodologySection
          {...sectionProps('limitations')}
        >
          <ul className={styles.limitations}>
            {[
              'coverage',
              'revisions',
              'geography',
              'causality',
              'prediction',
              'precision',
              'validation',
              'independence',
            ].map((key) => (
              <li key={key}>
                {t(`${base}.limitations.${key}`)}
              </li>
            ))}
          </ul>
        </MethodologySection>
      </div>
    </div>
  )
}
