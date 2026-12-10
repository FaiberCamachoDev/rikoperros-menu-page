# Riko Perros — página del menú

Vite + Tailwind v4.

```bash
npm ci
npm run dev       # desarrollo
npm run build     # genera dist/
npm run preview   # sirve dist/
```

## Deploy (Cloudflare Pages)

Publicado en https://rikomenu.kukustudio.com.co/ (también https://rikoperros-menu.pages.dev/).

- Proyecto Cloudflare Pages: `rikoperros-menu` (cuenta KUKU), direct upload (sin build en Cloudflare).
- DNS: CNAME `rikomenu` -> `rikoperros-menu.pages.dev` con proxy.

Para actualizar:

1. `npm ci && npm run build`
2. En el proyecto `rikoperros-menu`: "Create deployment" y subir `dist/`.

Si se sube como zip, crearlo con `tar -a -c -f menu.zip -C dist .` (rutas con `/`). No usar `Compress-Archive` de PowerShell 5.1: mete rutas con `\` y rompe `/assets`.

## Pendiente de contenido

Precios, `WHATSAPP_NUMBER` en `src/js/wpp.js` (vacío, el botón "Pedir ahora" se oculta), logo, textos y horario.
