import { useId } from 'react'
import styles from './OverviewHero.module.css'

const parcels = [
  { points: '330,0 455,0 480,89 350,108', color: '#A6B68C' },
  { points: '459,0 605,0 579,73 484,89', color: '#315D43' },
  { points: '609,0 720,0 720,121 583,73', color: '#C9B87A' },
  { points: '350,112 480,93 509,188 377,212', color: '#D8CE9E' },
  { points: '484,93 579,77 617,159 513,188', color: '#729467' },
  { points: '583,77 720,125 720,209 621,159', color: '#9DB08B' },
  { points: '377,216 509,192 543,299 410,326', color: '#567E58' },
  { points: '513,192 617,163 654,259 547,299', color: '#B7C7A3' },
  { points: '621,163 720,213 720,239 658,259', color: '#D3A75D' },
  { points: '410,330 543,303 575,390 430,390', color: '#C8C8A1' },
  { points: '547,303 654,263 720,380 720,390 579,390', color: '#315D43' },
  { points: '658,263 720,243 720,371', color: '#88A17B' },
] as const

export function ParcelArtwork() {
  const id = useId()
  const gridId = `${id}-grid`
  const textureId = `${id}-texture`

  return (
    <svg
      className={styles.artwork}
      viewBox="0 0 720 390"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern
          id={gridId}
          width="30"
          height="30"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M30 0H0V30"
            fill="none"
            stroke="#D8DCD2"
            strokeWidth="0.6"
          />
        </pattern>

        <pattern
          id={textureId}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(24)"
        >
          <path
            d="M0 0V6"
            stroke="#FFFFFF"
            strokeOpacity="0.19"
            strokeWidth="1.5"
          />
        </pattern>
      </defs>

      <rect
        width="720"
        height="390"
        fill={`url(#${gridId})`}
      />

      {parcels.map((parcel, index) => (
        <g
          key={parcel.points}
          className={styles.parcel}
          style={{ animationDelay: `${index * 65}ms` }}
        >
          <polygon
            points={parcel.points}
            fill={parcel.color}
          />
          <polygon
            points={parcel.points}
            fill={`url(#${textureId})`}
          />
        </g>
      ))}
    </svg>
  )
}
