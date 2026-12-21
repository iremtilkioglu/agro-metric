import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Play, Pause, RotateCcw } from 'lucide-react'
import styles from './ExplorerTimeline.module.css'

interface ExplorerTimelineProps {
  years: readonly number[]
  year: number
  onYearChange: (year: number) => void
}

export function ExplorerTimeline({
  years,
  year,
  onYearChange,
}: ExplorerTimelineProps) {
  const { t } = useTranslation()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)

  const index = Math.max(0, years.indexOf(year))
  const lastIndex = years.length - 1
  const isPlaying = playing && index < lastIndex

  useEffect(() => {
    if (!isPlaying) return

    const timer = window.setTimeout(() => {
      onYearChange(years[index + 1])

      if (index + 1 === lastIndex) {
        setPlaying(false)
      }
    }, 1200 / speed)

    return () => window.clearTimeout(timer)
  }, [
    isPlaying,
    index,
    lastIndex,
    speed,
    years,
    onYearChange,
  ])

  if (years.length === 0) return null

  function togglePlayback() {
    if (isPlaying) {
      setPlaying(false)
      return
    }

    if (index === lastIndex) {
      onYearChange(years[0])
    }

    setPlaying(true)
  }

  return (
    <section
      className={styles.timeline}
      aria-label={t('mapExplorer.timeline.title')}
    >
      <div className={styles.header}>
        <div>
          <h3>{t('mapExplorer.timeline.title')}</h3>
          <p>{t('mapExplorer.timeline.description')}</p>
        </div>

        <output className={styles.year}>{year}</output>
      </div>

      <div className={styles.controls}>
        <button
          type="button"
          className={styles.play}
          onClick={togglePlayback}
          disabled={years.length < 2}
          aria-label={t(
            isPlaying
              ? 'mapExplorer.timeline.pause'
              : 'mapExplorer.timeline.play',
          )}
        >
          {isPlaying
            ? <Pause size={18} aria-hidden="true" />
            : <Play size={18} aria-hidden="true" />}
        </button>

        <div className={styles.track}>
          <input
            type="range"
            min={0}
            max={lastIndex}
            step={1}
            name="timelineYear"
            value={index}
            disabled={years.length < 2}
            aria-label={t('mapExplorer.timeline.year')}
            aria-valuetext={String(year)}
            onChange={(event) => {
              setPlaying(false)
              onYearChange(years[Number(event.target.value)])
            }}
          />

          <div className={styles.labels} aria-hidden="true">
            {years.map((item) => (
              <span
                key={item}
                data-active={item === year}
              >
                {item}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          className={styles.reset}
          aria-label={t('mapExplorer.timeline.reset')}
          onClick={() => {
            setPlaying(false)
            onYearChange(years[0])
          }}
        >
          <RotateCcw size={18} aria-hidden="true" />
        </button>

        <select
          className={styles.speed}
          name="playbackSpeed"
          value={speed}
          aria-label={t('mapExplorer.timeline.speed')}
          onChange={(event) =>
            setSpeed(Number(event.target.value))
          }
        >
          <option value={0.5}>0.5×</option>
          <option value={1}>1×</option>
          <option value={2}>2×</option>
        </select>
      </div>
    </section>
  )
}
