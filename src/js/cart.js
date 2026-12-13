// Carrito en memoria: la página es de consulta, no guarda pedidos en ningún servidor.
import site from '@site-data'
import { h, put } from './dom.js'
import { formatCOP, visibleCategories } from './site-utils.js'

const catalog = new Map()
for (const c of visibleCategories(site)) for (const i of c.items) if (typeof i.price === 'number') catalog.set(i.id, i)

const qty = new Map()
const bar = document.getElementById('cart-bar')

/** Líneas del pedido actual: lo consume wpp.js para armar el mensaje. */
export const cartLines = () =>
  [...qty].map(([id, q]) => ({ name: catalog.get(id).name, qty: q, price: catalog.get(id).price }))

export const cartTotal = () => cartLines().reduce((s, l) => s + l.qty * l.price, 0)

// La barra es fija abajo: mientras se ve, el body reserva su alto para que no tape el pie ni los últimos botones.
const reservarEspacio = () => {
  document.body.style.paddingBottom = bar.hidden ? '' : `${bar.offsetHeight}px`
}
if (typeof ResizeObserver === 'function') new ResizeObserver(reservarEspacio).observe(bar)

const addButton = (it, label) =>
  h('button', { type: 'button', class: 'btn-outline', 'data-add': it.id, 'aria-label': `Agregar ${it.name} al pedido` }, label)

// En cada tarjeta: "Agregar" si el ítem no está en el pedido; si ya está, − cantidad +.
function renderSlots() {
  for (const slot of document.querySelectorAll('[data-qty-for]')) {
    const it = catalog.get(slot.dataset.qtyFor)
    if (!it) continue
    const q = qty.get(it.id) || 0
    slot.replaceChildren()
    if (!q) {
      put(slot, addButton(it, 'Agregar'))
      continue
    }
    put(slot, h('div', { class: 'qty-stepper', role: 'group', 'aria-label': `Cantidad de ${it.name}` },
      h('button', { type: 'button', class: 'btn-outline qty-btn', 'data-remove': it.id, 'aria-label': `Quitar un ${it.name} del pedido` }, '−'),
      h('span', { class: 'qty-value', 'aria-live': 'polite' }, String(q), h('span', { class: 'sr-only' }, ' en el pedido')),
      addButton(it, '+')))
    slot.querySelector('[data-add]').classList.add('qty-btn')
  }
}

function render() {
  // Los botones de la tarjeta se recrean: el foco vuelve al mismo botón (o a "Agregar" si la cantidad llegó a 0).
  const focused = document.activeElement
  const slot = focused?.closest?.('[data-qty-for]')
  const kind = focused?.hasAttribute?.('data-remove') ? '[data-remove]' : '[data-add]'
  renderSlots()
  if (slot) (slot.querySelector(kind) || slot.querySelector('[data-add]'))?.focus()

  const lines = cartLines()
  bar.hidden = lines.length === 0
  bar.replaceChildren()
  if (!lines.length) return reservarEspacio()
  const count = lines.reduce((s, l) => s + l.qty, 0)
  put(bar,
    h('p', { class: 'cart-summary', 'aria-live': 'polite' },
      `${count} ${count === 1 ? 'producto' : 'productos'} · ${formatCOP(cartTotal(), site.business.currency)}`),
    h('div', { class: 'flex gap-2' },
      h('button', { type: 'button', class: 'btn-outline', 'data-cart-clear': '' }, 'Vaciar'),
      h('button', { type: 'button', class: 'btn-orange px-5 py-2 text-sm', 'data-wpp': '' }, 'Pedir por WhatsApp')))
  reservarEspacio()
  document.dispatchEvent(new CustomEvent('cart:rendered'))
}

document.addEventListener('click', (e) => {
  const add = e.target.closest('[data-add]')
  if (add && catalog.has(add.dataset.add)) {
    qty.set(add.dataset.add, (qty.get(add.dataset.add) || 0) + 1)
    render()
  } else if (e.target.closest('[data-remove]')) {
    const id = e.target.closest('[data-remove]').dataset.remove
    const q = (qty.get(id) || 0) - 1
    if (q > 0) qty.set(id, q)
    else qty.delete(id)
    render()
  } else if (e.target.closest('[data-cart-clear]')) {
    qty.clear()
    render()
  }
})
