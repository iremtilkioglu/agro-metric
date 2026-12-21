import {
  useEffect,
  useRef,
} from 'react'
import type { EChartsType } from 'echarts/core'
import {
  echarts,
  type ChartOption,
} from '../../lib/charts/echarts'
import { baseChartOption } from '../../lib/charts/chart-theme'
import styles from './EChart.module.css'

interface EChartProps {
  option: ChartOption
  ariaLabel: string
  className?: string
}

export default function EChart({
  option,
  ariaLabel,
  className,
}: EChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<EChartsType | null>(null)

  useEffect(() => {
    const container = containerRef.current

    if (!container) return

    const chart = echarts.init(container, undefined, {
      renderer: 'canvas',
      devicePixelRatio: Math.min(
        window.devicePixelRatio || 1,
        2,
      ),
    })

    chartRef.current = chart

    let frame = 0

    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)

      frame = requestAnimationFrame(() => {
        if (!chart.isDisposed()) {
          chart.resize()
        }
      })
    })

    observer.observe(container)

    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      chart.dispose()
      chartRef.current = null
    }
  }, [])

  useEffect(() => {
    const chart = chartRef.current

    if (!chart) return

    const motion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    )

    function applyOption() {
      if (!chart || chart.isDisposed()) return

      const ariaOption = Array.isArray(option.aria)
        ? option.aria[0]
        : option.aria

      chart.setOption(
        {
          ...baseChartOption,
          ...option,
          animation:
            !motion.matches &&
            option.animation !== false,
          aria: {
            ...baseChartOption.aria,
            ...ariaOption,
            enabled: true,
            label: {
              ...ariaOption?.label,
              description: ariaLabel,
            },
          },
        },
        {
          notMerge: true,
        },
      )
    }

    applyOption()

    motion.addEventListener('change', applyOption)

    return () => {
      motion.removeEventListener('change', applyOption)
    }
  }, [option, ariaLabel])

  return (
    <div
      ref={containerRef}
      className={
        className
          ? styles.chart + ' ' + className
          : styles.chart
      }
      role="img"
      aria-label={ariaLabel}
    />
  )
}
