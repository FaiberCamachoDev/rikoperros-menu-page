// Funciones puras compartidas entre el navegador y vite.config.js (Node).
// Sin acceso a DOM ni a console: el sitio no debe loguear nada en producción.

/**
 * @typedef {Object} MenuItem
 * @property {string} id        Único dentro del sitio (se usa en el carrito).
 * @property {string} name
 * @property {string} [description]
 * @property {number} [price]   Pesos enteros (COP). Sin precio: el ítem se muestra sin botón de agregar.
 * @property {string} [image]   Ruta bajo /public o URL absoluta.
 * @property {number} [imageWidth]
 * @property {number} [imageHeight]
 * @property {string} [imageAlt]
 * @property {boolean} [available] false oculta el ítem.
 *
 * @typedef {Object} Category
 * @property {string} id
 * @property {string} name
 * @property {MenuItem[]} items
 *
 * @typedef {Object} ScheduleRow
 * @property {string[]} days    Mo Tu We Th Fr Sa Su
 * @property {string} opens     "HH:MM" 24 h
 * @property {string} closes    "HH:MM" 24 h
 */

export const E164 = /^\+[1-9]\d{7,14}$/

export const isE164 = (n) => typeof n === 'string' && E164.test(n)

export const DAY_LABEL = {
  Mo: 'Lunes', Tu: 'Martes', We: 'Miércoles', Th: 'Jueves',
  Fr: 'Viernes', Sa: 'Sábado', Su: 'Domingo',
}
const DAY_SCHEMA = {
  Mo: 'Monday', Tu: 'Tuesday', We: 'Wednesday', Th: 'Thursday',
  Fr: 'Friday', Sa: 'Saturday', Su: 'Sunday',
}

const isUrl = (u) => typeof u === 'string' && /^https?:\/\//i.test(u)

/** Devuelve una lista de problemas de datos (vacía si todo está bien). Solo avisa en el build. */
export function validateSite(site) {
  const problems = []
  if (site.whatsapp?.number && !isE164(site.whatsapp.number)) {
    problems.push('whatsapp.number no es E.164 (ej. +573001234567)')
  }
  if (site.phone && !isE164(site.phone)) problems.push('phone no es E.164')
  const ids = new Set()
  for (const c of site.categories ?? []) {
    for (const it of c.items ?? []) {
      if (ids.has(it.id)) problems.push(`id de ítem repetido: ${it.id}`)
      ids.add(it.id)
      if (it.image && !(it.imageWidth > 0 && it.imageHeight > 0)) {
        problems.push(`ítem ${it.id}: con image hacen falta imageWidth e imageHeight`)
      }
      if (it.image && !it.imageAlt) problems.push(`ítem ${it.id}: falta imageAlt`)
    }
  }
  for (const r of site.schedule ?? []) {
    if (!/^\d{2}:\d{2}$/.test(r.opens) || !/^\d{2}:\d{2}$/.test(r.closes)) {
      problems.push('schedule: opens/closes deben ser HH:MM')
    }
    for (const d of r.days ?? []) if (!DAY_LABEL[d]) problems.push(`schedule: día inválido ${d}`)
  }
  for (const k of ['instagram', 'facebook', 'tiktok']) {
    if (site.social?.[k] && !isUrl(site.social[k])) problems.push(`social.${k} debe ser una URL http(s)`)
  }
  return problems
}

/** Categorías con al menos un ítem disponible. */
export const visibleCategories = (site) =>
  (site.categories ?? [])
    .map((c) => ({ ...c, items: (c.items ?? []).filter((i) => i.name && i.available !== false) }))
    .filter((c) => c.items.length > 0)

export const formatCOP = (n, currency = 'COP') =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n)

/** wa.me exige solo dígitos: se quita el "+" del E.164. */
export function whatsappUrl(site, text) {
  const n = site.whatsapp?.number
  if (!isE164(n)) return null
  return `https://wa.me/${n.slice(1)}?text=${encodeURIComponent(text)}`
}

/**
 * @param {{greeting:string}} wa
 * @param {{name:string, qty:number, price:number}[]} lines
 */
export function buildOrderMessage(wa, lines, currency = 'COP') {
  const greeting = wa?.greeting || 'Hola, quiero hacer un pedido.'
  if (!lines.length) return greeting
  const body = lines.map((l) => `- ${l.qty} x ${l.name} (${formatCOP(l.price * l.qty, currency)})`)
  const total = lines.reduce((s, l) => s + l.price * l.qty, 0)
  return [greeting, '', 'Mi pedido:', ...body, '', `Total: ${formatCOP(total, currency)}`].join('\n')
}

const abs = (base, p) => (!p ? '' : isUrl(p) ? p : new URL(p, base).href)

export function buildJsonLd(site) {
  const b = site.business
  const a = site.address
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: b.name,
    url: b.url,
    description: b.description,
  }
  const img = abs(b.url, site.seo?.ogImage)
  if (img) ld.image = img
  if (b.logo) ld.logo = abs(b.url, b.logo)
  if (b.cuisine?.length) ld.servesCuisine = b.cuisine
  if (b.priceRange) ld.priceRange = b.priceRange
  if (site.phone) ld.telephone = site.phone
  if (b.email) ld.email = b.email
  if (a.street || a.locality) {
    ld.address = {
      '@type': 'PostalAddress',
      ...(a.street && { streetAddress: a.street }),
      addressLocality: a.locality,
      addressRegion: a.region,
      ...(a.postalCode && { postalCode: a.postalCode }),
      addressCountry: a.country,
    }
  }
  if (typeof a.latitude === 'number' && typeof a.longitude === 'number') {
    ld.geo = { '@type': 'GeoCoordinates', latitude: a.latitude, longitude: a.longitude }
  }
  const hours = (site.schedule ?? []).map((r) => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: r.days.map((d) => DAY_SCHEMA[d]),
    opens: r.opens,
    closes: r.closes,
  }))
  if (hours.length) ld.openingHoursSpecification = hours
  const sameAs = Object.values(site.social ?? {}).filter(isUrl)
  if (sameAs.length) ld.sameAs = sameAs
  const cats = visibleCategories(site)
  if (cats.length) {
    ld.hasMenu = {
      '@type': 'Menu',
      hasMenuSection: cats.map((c) => ({
        '@type': 'MenuSection',
        name: c.name,
        hasMenuItem: c.items.map((i) => ({
          '@type': 'MenuItem',
          name: i.name,
          ...(i.description && { description: i.description }),
          ...(typeof i.price === 'number' && {
            offers: { '@type': 'Offer', price: i.price, priceCurrency: b.currency },
          }),
        })),
      })),
    }
  }
  return ld
}
