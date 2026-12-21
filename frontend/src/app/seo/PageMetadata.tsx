import { generateStructuredData } from './structured-data'
import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { SITE_NAME } from './site-config'
import { resolvePageMetadata } from './page-metadata'

export function PageMetadata() {
  const { pathname } = useLocation()
  const { t } = useTranslation()

  useLayoutEffect(() => {
    document.head
      .querySelectorAll('[data-static-seo]')
      .forEach((element) => element.remove())
  }, [])

  const metadata = resolvePageMetadata(
    pathname,
    import.meta.env.VITE_SITE_URL,
  )

  const {
    page,
    language,
    metadataKey,
    canonical,
    alternates,
    robots,
    locale,
    alternateLocale,
  } = metadata

  const title = `${t(`seo.${metadataKey}.title`, {
    lng: language,
  })} | ${SITE_NAME}`

  const description = t(`seo.${metadataKey}.description`, {
    lng: language,
  })

  const structuredData = generateStructuredData(
    pathname,
    import.meta.env.VITE_SITE_URL,
    description,
  )

  return (
    <>
      {structuredData && (
        <script type="application/ld+json">
          {structuredData}
        </script>
      )}

      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="robots" content={robots} />

      {canonical && (
        <link rel="canonical" href={canonical} />
      )}

      {alternates.map((alternate) => (
        <link
          key={alternate.language}
          rel="alternate"
          hrefLang={alternate.language}
          href={alternate.href}
        />
      ))}

      {page && (
        <>
          <meta property="og:type" content="website" />
          <meta property="og:site_name" content={SITE_NAME} />
          <meta property="og:title" content={title} />
          <meta property="og:description" content={description} />
          <meta property="og:locale" content={locale} />
          <meta
            property="og:locale:alternate"
            content={alternateLocale}
          />

          {canonical && (
            <meta property="og:url" content={canonical} />
          )}

          <meta name="twitter:card" content="summary" />
          <meta name="twitter:title" content={title} />
          <meta name="twitter:description" content={description} />
        </>
      )}
    </>
  )
}
