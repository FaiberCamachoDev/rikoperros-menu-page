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

## Contenido

Todo el contenido de negocio vive en `src/data/site.json` (tipos documentados en `src/js/site-utils.js`). No hay que tocar HTML:

- `whatsapp.number` en E.164 (`+573001234567`): sin número válido el botón "Pedir ahora" se oculta.
- `categories[].items[]`: con `price` (COP enteros) aparece el botón "Agregar" y el pedido se arma en el mensaje de WhatsApp.
- Una sección sin datos (menú, nosotros, ubicación, contacto) se oculta sola, igual que su enlace del menú.
- Imágenes en `public/` con `imageWidth`/`imageHeight` y `imageAlt` (el build avisa si faltan).
- El build genera SEO (Open Graph, Twitter, JSON-LD `Restaurant`), `sitemap.xml`, `robots.txt` y `manifest.webmanifest` desde el mismo JSON.
- `SITE_DATA=ruta/otro.json npm run build` compila con un JSON de prueba sin tocar el real.
