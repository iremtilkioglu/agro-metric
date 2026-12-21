import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router'
import { getPageFromPath } from './routes'

export function ScrollManager() {
  const location = useLocation()
  const navigationType = useNavigationType()

  const previousLocation = useRef<typeof location | null>(null)
  const positions = useRef(new Map<string, number>())
  const currentKey = useRef(location.key)

  useLayoutEffect(() => {
    const previousRestoration = window.history.scrollRestoration

    window.history.scrollRestoration = 'manual'

    const savePosition = () => {
      positions.current.set(currentKey.current, window.scrollY)
    }

    window.addEventListener('scroll', savePosition, {
      passive: true,
    })

    return () => {
      window.removeEventListener('scroll', savePosition)
      window.history.scrollRestoration = previousRestoration
    }
  }, [])

  useLayoutEffect(() => {
    const previous = previousLocation.current

    const previousPage = previous
      ? getPageFromPath(previous.pathname) ?? previous.pathname
      : null

    const currentPage =
      getPageFromPath(location.pathname) ?? location.pathname

    const pageChanged = previousPage !== currentPage

    const hashChanged = previous?.hash !== location.hash

    previousLocation.current = location
    currentKey.current = location.key

    if (previous?.key === location.key) {
      return
    }

    const savedPosition = positions.current.get(location.key)

    if (
      navigationType === 'POP' &&
      savedPosition !== undefined
    ) {
      window.scrollTo({
        top: savedPosition,
        behavior: 'instant',
      })
      return
    }

    if (location.hash && (hashChanged || pageChanged)) {
      let targetId = location.hash.slice(1)

      try {
        targetId = decodeURIComponent(targetId)
      } catch {
        // Keep the original fragment if decoding fails.
      }

      const target = document.getElementById(targetId)

      if (target) {
        target.scrollIntoView({
          block: 'start',
          behavior: 'instant',
        })
        return
      }
    }

    if (pageChanged) {
      window.scrollTo({
        top: 0,
        behavior: 'instant',
      })
    }

    positions.current.set(location.key, window.scrollY)
  }, [location, navigationType])

  return null
}
