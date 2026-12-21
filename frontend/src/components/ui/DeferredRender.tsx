import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import styles from './DeferredRender.module.css'

interface DeferredRenderProps {
  children: ReactNode
  label: string
  rootMargin?: string
}

export function DeferredRender({
  children,
  label,
  rootMargin = '400px 0px',
}: DeferredRenderProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const restoreFocusRef = useRef(false)
  const [isActivated, setIsActivated] = useState(
    () => typeof IntersectionObserver === 'undefined',
  )

  useEffect(() => {
    if (isActivated) return

    const element = containerRef.current

    if (!element) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          restoreFocusRef.current =
            document.activeElement === buttonRef.current

          setIsActivated(true)
          observer.disconnect()
        }
      },
      { rootMargin },
    )

    observer.observe(element)

    return () => observer.disconnect()
  }, [isActivated, rootMargin])

  useLayoutEffect(() => {
    if (isActivated && restoreFocusRef.current) {
      if (document.activeElement === document.body) {
        containerRef.current?.focus({ preventScroll: true })
      }

      restoreFocusRef.current = false
    }
  }, [isActivated])

  return (
    <div
      ref={containerRef}
      className={styles.container}
      tabIndex={-1}
      role="group"
      aria-label={label}
    >
      {isActivated ? (
        children
      ) : (
        <div className={styles.placeholder}>
          <button
            ref={buttonRef}
            type="button"
            className={styles.activate}
            onClick={() => {
              restoreFocusRef.current =
                document.activeElement === buttonRef.current

              setIsActivated(true)
            }}
          >
            {label}
          </button>
        </div>
      )}
    </div>
  )
}
