import { lazy, Suspense } from 'react'
import { RouteLoadingState } from '../components/ui/RouteLoadingState'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { LanguageSync } from './LanguageSync'
import { ScrollManager } from './ScrollManager'
import { AppShell } from '../layouts/AppShell'
import { PageMetadata } from './seo/PageMetadata'
import {
  DEFAULT_LANGUAGE,
  getLocalizedPath,
  SUPPORTED_LANGUAGES,
} from './routes'
import type { PageKey } from './routes'

const pages = {
  overview: lazy(
    () => import('../features/overview/OverviewPage'),
  ),
  mapExplorer: lazy(
    () => import('../features/map-explorer/MapExplorerPage'),
  ),
  production: lazy(
    () => import('../features/production/ProductionPage'),
  ),
  land: lazy(
    () => import('../features/land/LandPage'),
  ),
  methodology: lazy(
    () => import('../features/methodology/MethodologyPage'),
  ),
}

const NotFoundPage = lazy(
  () => import('./NotFoundPage'),
)

const legacyRoutes: Record<string, PageKey> = {
  '/': 'overview',
  '/map': 'mapExplorer',
  '/production': 'production',
  '/land': 'land',
  '/methodology': 'methodology',
}

function LegacyRedirect({ page }: { page: PageKey }) {
  const { search, hash } = useLocation()

  return (
    <Navigate
      to={{
        pathname: getLocalizedPath(page, DEFAULT_LANGUAGE),
        search,
        hash,
      }}
      replace
    />
  )
}

export function AppRouter() {

  return (
    <LanguageSync>
      <PageMetadata />
      <AppShell>
        <Suspense fallback={<RouteLoadingState />}>
          <Routes>
            {SUPPORTED_LANGUAGES.flatMap((language) =>
              (Object.keys(pages) as PageKey[]).map((page) => {
                const Page = pages[page]
                const path = getLocalizedPath(page, language)

                return (
                  <Route
                    key={path}
                    path={path}
                    element={<Page />}
                    caseSensitive
                  />
                )
              }),
            )}

            {Object.entries(legacyRoutes).map(([path, page]) => (
              <Route
                key={path}
                path={path}
                element={<LegacyRedirect page={page} />}
                caseSensitive
              />
            ))}

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <ScrollManager />
        </Suspense>
      </AppShell>
    </LanguageSync>
  )
}
