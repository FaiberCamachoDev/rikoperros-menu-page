// Protege la regresión "null"/"false" visibles: renderiza el DOM real con cada JSON de datos.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Rutas desde la raíz del repo: con happy-dom import.meta.url no es file://.
const read = (p) => JSON.parse(readFileSync(resolve(process.cwd(), p), 'utf8'))
const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8')
const bodyHtml = html.match(/<body[^>]*>([\s\S]*)<\/body>/)[1].replace(/<script[\s\S]*?<\/script>/g, '')

const cases = {
  'site.json actual': read('src/data/site.json'),
  'datos de ejemplo': read('tests/fixtures/site.sample.json'),
}

describe.each(Object.entries(cases))('render con %s', (_, data) => {
  beforeEach(async () => {
    document.body.innerHTML = bodyHtml
    vi.resetModules()
    vi.doMock('@site-data', () => ({ default: data }))
    await import('../src/js/menu.js')
  })

  it('el texto visible no contiene null, false ni undefined', () => {
    const visible = document.body.textContent
    for (const bad of ['null', 'false', 'undefined', 'NaN']) expect(visible).not.toContain(bad)
  })

  it('no deja secciones visibles vacías', () => {
    for (const s of document.querySelectorAll('main > section:not([hidden])')) {
      expect(s.textContent.trim().length).toBeGreaterThan(0)
    }
  })
})
