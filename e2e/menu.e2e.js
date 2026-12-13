import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const MOVIL = { width: 360, height: 740 }
const ESCRITORIO = { width: 1280, height: 800 }

// Las fuentes de Google no hacen falta para probar y fuera de línea solo meten ruido en la consola.
// window.open se reemplaza para leer el enlace de WhatsApp sin salir de la página.
test.beforeEach(async ({ page }) => {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }))
  await page.addInitScript(() => {
    window.__abiertos = []
    window.open = (url) => { window.__abiertos.push(String(url)); return null }
  })
  const errores = []
  page.on('pageerror', (e) => errores.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()) })
  test.info().errores = errores
})

test.afterEach(async () => {
  expect(test.info().errores, 'errores de JavaScript en la página').toEqual([])
})

const sinScrollHorizontal = async (page) => {
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }))
  expect(sw, 'la página no debe desbordar a lo ancho').toBeLessThanOrEqual(cw)
}

const axe = async (page) => {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  const graves = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  expect(graves.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

for (const [nombre, viewport] of [['celular', MOVIL], ['escritorio', ESCRITORIO]]) {
  test.describe(`en ${nombre}`, () => {
    test.use({ viewport })

    test('se ve el menú, se arma un pedido y sale a WhatsApp con el detalle', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await page.getByRole('link', { name: 'Ver el menú' }).click()
      await expect(page.getByRole('heading', { name: 'Perros calientes' })).toBeVisible()
      await sinScrollHorizontal(page)

      const barra = page.getByRole('region', { name: 'Tu pedido' })
      await expect(barra).toBeHidden()

      await page.getByRole('button', { name: 'Agregar Perro Sencillo al pedido' }).click()
      await page.getByRole('button', { name: 'Agregar Perro Sencillo al pedido' }).click()
      await page.getByRole('button', { name: 'Agregar Clásica al pedido' }).click()
      await expect(barra).toBeVisible()
      await expect(barra).toContainText('3 productos')
      await expect(barra).toContainText('46.000')
      await sinScrollHorizontal(page)
      await axe(page)

      await barra.getByRole('button', { name: 'Pedir por WhatsApp' }).click()
      const abiertos = await page.evaluate(() => window.__abiertos)
      expect(abiertos).toHaveLength(1)
      const url = new URL(abiertos[0])
      expect(url.origin + url.pathname).toBe('https://wa.me/573001234567')
      const texto = url.searchParams.get('text')
      expect(texto).toContain('- 2 x Perro Sencillo')
      expect(texto).toContain('- 1 x Clásica')
      expect(texto).toMatch(/Total: \$\s?46\.000/)

      await barra.getByRole('button', { name: 'Vaciar' }).click()
      await expect(barra).toBeHidden()
    })

    test('en la tarjeta se suma y se resta de a uno, y en 0 vuelve a "Agregar"', async ({ page }) => {
      await page.goto('/#menu')
      const barra = page.getByRole('region', { name: 'Tu pedido' })
      const tarjeta = page.locator('li.menu-card', { hasText: 'Perro Sencillo' })

      await tarjeta.getByRole('button', { name: 'Agregar Perro Sencillo al pedido' }).click()
      const grupo = tarjeta.getByRole('group', { name: 'Cantidad de Perro Sencillo' })
      await expect(grupo).toContainText('1')
      // El foco sigue en el botón + para poder sumar de nuevo con Enter.
      await expect(tarjeta.getByRole('button', { name: 'Agregar Perro Sencillo al pedido' })).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(grupo).toContainText('2')
      await expect(barra).toContainText('2 productos')
      await expect(barra).toContainText('24.000')

      await tarjeta.getByRole('button', { name: 'Quitar un Perro Sencillo del pedido' }).click()
      await expect(grupo).toContainText('1')
      await expect(barra).toContainText('1 producto ·')
      await expect(tarjeta.getByRole('button', { name: 'Quitar un Perro Sencillo del pedido' })).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(grupo).toBeHidden()
      await expect(barra).toBeHidden()
      await expect(tarjeta.getByRole('button', { name: 'Agregar Perro Sencillo al pedido' })).toHaveText('Agregar')
      await expect(tarjeta.getByRole('button', { name: 'Agregar Perro Sencillo al pedido' })).toBeFocused()
      await sinScrollHorizontal(page)
    })

    test('"Vaciar" deja todas las tarjetas en "Agregar"', async ({ page }) => {
      await page.goto('/#menu')
      await page.getByRole('button', { name: 'Agregar Clásica al pedido' }).click()
      await page.getByRole('button', { name: 'Agregar Perro Sencillo al pedido' }).click()
      await page.getByRole('button', { name: 'Vaciar' }).click()
      await expect(page.getByRole('button', { name: /^Quitar un/ })).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Agregar Clásica al pedido' })).toHaveText('Agregar')
    })

    test('con el pedido abierto, la barra no tapa el último producto ni el pie', async ({ page }) => {
      await page.goto('/#menu')
      const botones = page.getByRole('button', { name: /^Agregar .* al pedido$/ })
      await botones.first().click()
      await expect(page.getByRole('region', { name: 'Tu pedido' })).toBeVisible()
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
      // Cada botón de agregar y el último texto de la página deben poder verse por encima de la barra.
      const tapados = await page.evaluate(() => {
        const barra = document.getElementById('cart-bar').getBoundingClientRect()
        const pie = document.querySelector('#footer p').getBoundingClientRect()
        return pie.bottom > barra.top ? ['pie de página'] : []
      })
      expect(tapados, 'lo que queda debajo de la barra del pedido').toEqual([])

      await page.getByRole('button', { name: 'Vaciar' }).click()
      expect(await page.evaluate(() => document.body.style.paddingBottom)).toBe('')
    })

    test('la página carga sin errores de accesibilidad graves', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await sinScrollHorizontal(page)
      await axe(page)
    })
  })
}

test.describe('menú de navegación en celular', () => {
  test.use({ viewport: MOVIL })

  test('abre, lleva a la sección y se cierra con un toque o con Escape', async ({ page }) => {
    await page.goto('/')
    const boton = page.getByRole('button', { name: 'Abrir menú' })
    await expect(boton).toHaveAttribute('aria-expanded', 'false')
    await boton.click()
    const nav = page.getByRole('navigation', { name: 'Principal móvil' })
    await expect(nav).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cerrar menú' })).toHaveAttribute('aria-expanded', 'true')

    await nav.getByRole('link', { name: 'Ubicación' }).click()
    await expect(nav).toBeHidden()
    await expect(page.getByRole('heading', { name: 'Ubicación' })).toBeInViewport()

    await page.getByRole('button', { name: 'Abrir menú' }).click()
    await expect(nav).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(nav).toBeHidden()
    await expect(page.getByRole('button', { name: 'Abrir menú' })).toBeFocused()
  })

  test('el producto con nombre muy largo no rompe la tarjeta', async ({ page }) => {
    await page.goto('/#menu')
    const tarjeta = page.locator('li.menu-card', { hasText: 'XXXXXXXX' })
    const caja = await tarjeta.boundingBox()
    expect(caja.x).toBeGreaterThanOrEqual(0)
    expect(caja.x + caja.width).toBeLessThanOrEqual(MOVIL.width)
  })
})
