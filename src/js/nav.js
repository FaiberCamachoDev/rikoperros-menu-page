const navbar       = document.getElementById('navbar')
const mobileMenu   = document.getElementById('mobile-menu')
const btnHamburger = document.getElementById('btn-hamburger')
const iconOpen     = document.getElementById('icon-open')
const iconClose    = document.getElementById('icon-close')

let menuAbierto = false

window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 10)
}, { passive: true })

function setMenu(abierto) {
  menuAbierto = abierto
  mobileMenu.hidden = !abierto
  mobileMenu.style.maxHeight = abierto ? mobileMenu.scrollHeight + 'px' : '0'
  btnHamburger.setAttribute('aria-expanded', String(abierto))
  btnHamburger.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú')
  iconOpen.classList.toggle('hidden', abierto)
  iconClose.classList.toggle('hidden', !abierto)
}

btnHamburger.addEventListener('click', () => setMenu(!menuAbierto))
mobileMenu.addEventListener('click', (e) => {
  if (e.target.closest('[data-close-menu], [data-wpp]')) setMenu(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menuAbierto) { setMenu(false); btnHamburger.focus() }
})
