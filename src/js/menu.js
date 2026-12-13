// Pinta las secciones a partir de src/data/site.json. Sección sin datos = sección oculta.
import site from '@site-data'
import { h, put } from './dom.js'
import { DAY_LABEL, formatCOP, isE164, visibleCategories } from './site-utils.js'

const { business: b, hero, about, address: a, social } = site
const $ = (id) => document.getElementById(id)
const cats = visibleCategories(site)
const sectionTitle = (id, text) =>
  h('h2', { id: `${id}-title`, class: 'font-display text-2xl font-bold uppercase text-brand-dark text-center' }, text)

const img = (src, w, hgt, alt, cls = '', eager = false) =>
  h('img', { src, width: w, height: hgt, alt: alt || '', class: cls, loading: eager ? 'eager' : 'lazy', decoding: 'async' })

// ── Marca (logo o texto con la última palabra acentuada) ──
function renderBrand() {
  const brand = $('brand')
  brand.setAttribute('aria-label', `${b.name}, inicio`)
  if (b.logo && b.logoWidth > 0 && b.logoHeight > 0) {
    put(brand, img(b.logo, b.logoWidth, b.logoHeight, `Logo de ${b.name}`, 'h-10 w-auto', true))
    return
  }
  const words = b.name.trim().split(/\s+/)
  const last = words.length > 1 ? words.pop() : ''
  put(brand, h('span', { class: 'font-display font-bold text-xl uppercase tracking-wide' },
    h('span', { class: 'text-brand-dark' }, words.join(' ')),
    last && ' ',
    last && h('span', { class: 'text-brand-accent' }, last)))
}

// ── Hero ──
function renderHero() {
  const s = $('inicio')
  const title = hero.title || b.name
  const sub = hero.subtitle || b.slogan
  put(s, 
    hero.image && hero.imageWidth > 0 && hero.imageHeight > 0
      ? img(hero.image, hero.imageWidth, hero.imageHeight, hero.imageAlt, 'mx-auto mb-6 w-full max-w-2xl rounded-2xl h-auto', true)
      : null,
    h('h1', { id: 'hero-title', class: 'font-display text-3xl font-bold uppercase text-brand-dark' }, title),
    sub && h('p', { class: 'mt-3 text-base text-gray-700 max-w-xl mx-auto' }, sub),
    cats.length === 0 && h('p', { class: 'mt-2 text-sm text-gray-600' }, 'Menú próximamente'),
    cats.length > 0 && h('a', { href: '#menu', class: 'btn-orange mt-6 px-8 py-3 text-sm' }, 'Ver el menú'),
  )
}

// ── Menú ──
function renderMenu() {
  if (!cats.length) return false
  const s = $('menu')
  put(s, sectionTitle('menu', 'Menú'))
  if (cats.length > 1) {
    put(s, h('nav', { class: 'mt-4 flex flex-wrap justify-center gap-2', 'aria-label': 'Categorías' },
      cats.map((c) => h('a', { href: `#cat-${c.id}`, class: 'chip' }, c.name))))
  }
  for (const c of cats) {
    put(s, h('div', { class: 'mt-10 max-w-5xl mx-auto' },
      h('h3', { id: `cat-${c.id}`, class: 'scroll-mt-20 font-display text-xl font-semibold uppercase text-brand-dark mb-4' }, c.name),
      h('ul', { class: 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' }, c.items.map((it) => {
        const priced = typeof it.price === 'number'
        return h('li', { class: 'menu-card' },
          it.image && it.imageWidth > 0 && it.imageHeight > 0 &&
            img(it.image, it.imageWidth, it.imageHeight, it.imageAlt || it.name, 'w-full h-auto rounded-xl mb-3'),
          h('div', { class: 'flex items-start justify-between gap-3' },
            h('h4', { class: 'font-semibold text-brand-dark break-words min-w-0' }, it.name),
            priced && h('span', { class: 'font-bold text-brand-accent whitespace-nowrap' }, formatCOP(it.price, b.currency))),
          it.description && h('p', { class: 'mt-1 text-sm text-gray-700' }, it.description),
          // cart.js cambia este contenedor por los botones − cantidad + cuando el ítem ya está en el pedido.
          priced && h('div', { class: 'mt-3', 'data-qty-for': it.id },
            h('button', { type: 'button', class: 'btn-outline', 'data-add': it.id, 'aria-label': `Agregar ${it.name} al pedido` }, 'Agregar'))
        )
      }))))
  }
  return true
}

// ── Nosotros ──
function renderAbout() {
  if (!about.text && !about.highlights?.length) return false
  const s = $('nosotros')
  put(s, 
    sectionTitle('nosotros', about.title || 'Nosotros'),
    about.text && h('p', { class: 'mt-4 max-w-2xl mx-auto text-center text-gray-700' }, about.text),
    about.highlights?.length > 0 && h('ul', { class: 'mt-8 max-w-4xl mx-auto grid gap-4 sm:grid-cols-3' },
      about.highlights.map((x) => h('li', { class: 'menu-card' },
        h('h3', { class: 'font-semibold text-brand-dark' }, x.title),
        x.text && h('p', { class: 'mt-1 text-sm text-gray-700' }, x.text)))))
  return true
}

const timeLabel = (r) => `${r.opens} - ${r.closes}`
const daysLabel = (days) => days.length === 1 ? DAY_LABEL[days[0]] : `${DAY_LABEL[days[0]]} a ${DAY_LABEL[days[days.length - 1]]}`

// ── Ubicación ──
function renderLocation() {
  const hasAddr = Boolean(a.street)
  const hasSchedule = site.schedule?.length > 0
  if (!hasAddr && !hasSchedule && !a.mapEmbedUrl) return false
  const s = $('ubicacion')
  put(s, sectionTitle('ubicacion', 'Ubicación'),
    h('div', { class: 'mt-6 max-w-4xl mx-auto grid gap-6 md:grid-cols-2' },
      h('div', { class: 'text-center md:text-left' },
        hasAddr && h('p', { class: 'text-gray-800' }, [a.street, a.locality, a.region].filter(Boolean).join(', ')),
        a.mapsUrl && h('a', { href: a.mapsUrl, target: '_blank', rel: 'noopener', class: 'link-accent mt-2 inline-block' }, 'Cómo llegar'),
        hasSchedule && h('div', { class: 'mt-4' },
          h('h3', { class: 'font-semibold text-brand-dark' }, 'Horario'),
          h('ul', { class: 'mt-1 text-gray-700' }, site.schedule.map((r) => h('li', {}, `${daysLabel(r.days)}: ${timeLabel(r)}`))))),
      a.mapEmbedUrl && h('iframe', { src: a.mapEmbedUrl, title: `Mapa de ${b.name}`, loading: 'lazy', width: 600, height: 300,
        class: 'w-full h-64 rounded-xl border-0', referrerpolicy: 'no-referrer-when-downgrade' })))
  return true
}

// ── Contacto ──
function renderContact() {
  const links = [
    isE164(site.whatsapp.number) && { label: 'WhatsApp', href: `https://wa.me/${site.whatsapp.number.slice(1)}` },
    isE164(site.phone) && { label: `Llamar ${site.phone}`, href: `tel:${site.phone}` },
    b.email && { label: b.email, href: `mailto:${b.email}` },
    social.instagram && { label: 'Instagram', href: social.instagram },
    social.facebook && { label: 'Facebook', href: social.facebook },
    social.tiktok && { label: 'TikTok', href: social.tiktok },
  ].filter(Boolean)
  if (!links.length) return false
  put($('contacto'), sectionTitle('contacto', 'Contacto'),
    h('ul', { class: 'mt-6 flex flex-wrap justify-center gap-3' }, links.map((l) =>
      h('li', {}, h('a', { href: l.href, class: 'chip', ...(l.href.startsWith('http') && { target: '_blank', rel: 'noopener' }) }, l.label)))))
  return true
}

// ── Montaje + navegación sin enlaces a secciones vacías ──
renderBrand()
renderHero()
const shown = [
  ['menu', 'Menú', renderMenu()],
  ['nosotros', about.title || 'Nosotros', renderAbout()],
  ['ubicacion', 'Ubicación', renderLocation()],
  ['contacto', 'Contacto', renderContact()],
].filter((x) => x[2])

for (const [id] of shown) $(id).hidden = false

const navLinks = (cls, onClick) =>
  [['inicio', 'Inicio'], ...shown].map(([id, label]) => h('a', { href: `#${id}`, class: cls, ...(onClick && { 'data-close-menu': '' }) }, label))
put($('nav-desktop'), ...navLinks('nav-link').slice(1))
put($('nav-mobile'), ...navLinks('nav-link py-3 border-b border-gray-100', true))
if (!shown.length) $('nav-desktop').hidden = true
