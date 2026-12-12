import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { buildJsonLd, validateSite } from './src/js/site-utils.js'

// SITE_DATA permite probar con un JSON de ejemplo sin tocar src/data/site.json.
const dataFile = process.env.SITE_DATA || 'src/data/site.json'
const dataPath = resolve(dirname(fileURLToPath(import.meta.url)), dataFile)
const site = JSON.parse(readFileSync(dataPath, 'utf8'))

// PUBLIC_ENV=preview marca el build como no productivo (dev/PR): noindex + etiqueta PREVIEW.
// Cualquier otro valor (o ninguno) deja el build de produccion intacto.
const isPreview = process.env.PUBLIC_ENV === 'preview'
const PREVIEW_BADGE = '<div id="preview-badge" role="status" style="position:fixed;bottom:12px;left:12px;z-index:2147483647;'
  + 'background:#111;color:#fff;font:700 12px/1 system-ui,sans-serif;letter-spacing:.1em;padding:8px 12px;'
  + 'border-radius:6px;opacity:.9;pointer-events:none">PREVIEW</div>'

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const absUrl = (p) => (!p ? '' : /^https?:\/\//i.test(p) ? p : new URL(p, site.business.url).href)

function siteMeta() {
  const b = site.business
  const title = `${b.name} — Menú`
  const og = absUrl(site.seo.ogImage)
  const ogTags = [
    ['og:type', 'restaurant.restaurant'], ['og:site_name', b.name], ['og:title', title],
    ['og:description', b.description], ['og:url', b.url + '/'], ['og:locale', site.seo.locale],
    ...(og ? [['og:image', og], ['og:image:width', site.seo.ogImageWidth], ['og:image:height', site.seo.ogImageHeight], ['og:image:alt', site.seo.ogImageAlt]] : []),
  ].map(([p, c]) => `<meta property="${p}" content="${esc(c)}" />`)
  const twTags = [
    ['twitter:card', og ? 'summary_large_image' : 'summary'], ['twitter:title', title], ['twitter:description', b.description],
    ...(og ? [['twitter:image', og], ['twitter:image:alt', site.seo.ogImageAlt]] : []),
  ].map(([n, c]) => `<meta name="${n}" content="${esc(c)}" />`)
  const ld = JSON.stringify(buildJsonLd(site)).replace(/</g, '\\u003c')
  return {
    name: 'site-meta',
    buildStart() {
      for (const p of validateSite(site)) this.warn(`[site.json] ${p}`)
    },
    transformIndexHtml(html) {
      return html
        .replace('%SITE_TITLE%', esc(title))
        .replace('%SITE_DESCRIPTION%', esc(b.description))
        .replace('<!--SITE_HEAD-->', [
          ...(isPreview ? ['<meta name="robots" content="noindex, nofollow" />'] : []),
          `<link rel="canonical" href="${esc(b.url)}/" />`,
          ...ogTags, ...twTags,
          `<script type="application/ld+json">${ld}</script>`,
        ].join('\n    '))
        .replace('</body>', isPreview ? `${PREVIEW_BADGE}\n  </body>` : '</body>')
    },
    generateBundle() {
      if (isPreview) {
        // robots.txt bloquea rastreo; _headers (Cloudflare Pages) manda X-Robots-Tag aunque el HTML no se lea.
        this.emitFile({ type: 'asset', fileName: 'robots.txt', source: 'User-agent: *\nDisallow: /\n' })
        this.emitFile({ type: 'asset', fileName: '_headers', source: '/*\n  X-Robots-Tag: noindex, nofollow\n' })
      }
      const today = new Date().toISOString().slice(0, 10)
      if (!isPreview) this.emitFile({ type: 'asset', fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${b.url}/</loc><lastmod>${today}</lastmod></url>\n</urlset>\n` })
      if (!isPreview) this.emitFile({ type: 'asset', fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\n\nSitemap: ${b.url}/sitemap.xml\n` })
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest',
        source: JSON.stringify({ name: b.name, short_name: b.name.replace(/ Express$/i, ''), description: b.description,
          lang: 'es-CO', start_url: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#B93A08',
          icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }] }, null, 2) })
    },
  }
}

export default defineConfig({
  plugins: [tailwindcss(), siteMeta()],
  resolve: { alias: { '@site-data': dataPath } },
})
