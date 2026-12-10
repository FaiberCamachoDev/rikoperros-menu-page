// Número de WhatsApp en formato internacional sin "+" ni espacios (ej. "573001234567").
// Pendiente de definir: mientras esté vacío, los botones "Pedir ahora" se ocultan.
export const WHATSAPP_NUMBER = ''

const MENSAJE = 'Hola, quiero hacer un pedido en Riko Perros Express.'

const urlWhatsApp = () =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(MENSAJE)}`

window.abrirWhatsApp = () => {
  if (!WHATSAPP_NUMBER) return
  window.open(urlWhatsApp(), '_blank', 'noopener')
}

if (!WHATSAPP_NUMBER) {
  document.querySelectorAll('[data-wpp]').forEach((el) => {
    el.style.setProperty('display', 'none', 'important')
  })
}
