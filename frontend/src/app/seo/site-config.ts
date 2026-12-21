import { normalizeSiteOrigin } from './site-origin'

export const SITE_NAME = 'Agro Metric'

export const SITE_URL = normalizeSiteOrigin(
  import.meta.env.VITE_SITE_URL,
)

export function getAbsoluteUrl(path: string): string | null {
  if (!SITE_URL || !path.startsWith('/')) {
    return null
  }

  try {
    const url = new URL(path, SITE_URL)

    if (url.origin !== SITE_URL) {
      return null
    }

    return url.href
  } catch {
    return null
  }
}
