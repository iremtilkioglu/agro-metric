import { generateStaticHtml } from './scripts/seo/static-html.ts'
import { ROUTES } from './src/app/routes.ts'
import { generateSitemap } from './src/app/seo/sitemap.ts'
import { normalizeSiteOrigin } from './src/app/seo/site-origin.ts'
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
} from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  const apiTarget =
    env.API_PROXY_TARGET || 'http://127.0.0.1:8000'

  return {
    plugins: [
      react(),
      {
        name: 'agro-metric-seo-assets',
        apply: 'build',
        generateBundle() {
          const origin = normalizeSiteOrigin(env.VITE_SITE_URL)
          const sitemap = generateSitemap(env.VITE_SITE_URL)

          if (!origin || !sitemap) {
            return
          }

          const robots = readFileSync(
            resolve(process.cwd(), 'public/robots.txt'),
            'utf8',
          )

          this.emitFile({
            type: 'asset',
            fileName: 'sitemap.xml',
            source: sitemap,
          })

          this.emitFile({
            type: 'asset',
            fileName: 'robots.txt',
            source: [
              robots.trimEnd(),
              '',
              `Sitemap: ${origin}/sitemap.xml`,
              '',
            ].join(String.fromCharCode(10)),
          })
        },
        writeBundle(options) {
          if (!options.dir) {
            throw new Error('Missing build output directory')
          }

          const outputDir = resolve(options.dir)
          const indexPath = resolve(outputDir, 'index.html')
          const html = readFileSync(indexPath, 'utf8')

          for (const routes of Object.values(ROUTES)) {
            for (const pathname of Object.values(routes)) {
              const directory = resolve(
                outputDir,
                pathname.slice(1),
              )

              mkdirSync(directory, { recursive: true })

              writeFileSync(
                resolve(directory, 'index.html'),
                generateStaticHtml(
                  html,
                  pathname,
                  env.VITE_SITE_URL,
                ),
              )
            }
          }

          writeFileSync(
            resolve(outputDir, '404.html'),
            generateStaticHtml(
              html,
              '/not-found',
              env.VITE_SITE_URL,
            ),
          )

          writeFileSync(
            indexPath,
            generateStaticHtml(
              html,
              '/',
              env.VITE_SITE_URL,
            ),
          )
        },
      },
    ],
    server: {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy':
          'camera=(), microphone=(), geolocation=()',
      },
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
  }
})
