import site from '@site-data'
import { cartLines } from './cart.js'
import { buildOrderMessage, whatsappUrl } from './site-utils.js'

const abrir = () => {
  const url = whatsappUrl(site, buildOrderMessage(site.whatsapp, cartLines(), site.business.currency))
  if (url) window.open(url, '_blank', 'noopener')
}

// Sin número válido (E.164) los botones "Pedir ahora" se ocultan en vez de apuntar a un wa.me roto.
const valido = whatsappUrl(site, '') !== null

function sincronizar() {
  document.querySelectorAll('[data-wpp]').forEach((el) => {
    el.style.setProperty('display', valido ? '' : 'none', 'important')
    if (valido) el.style.removeProperty('display')
  })
}

document.addEventListener('click', (e) => {
  if (valido && e.target.closest('[data-wpp]')) abrir()
})
document.addEventListener('cart:rendered', sincronizar)
sincronizar()
