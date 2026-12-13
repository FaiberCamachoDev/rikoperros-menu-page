# Riko Perros — página del menú

Vite + Tailwind v4.

```bash
npm ci
npm run dev       # desarrollo
npm run build     # genera dist/
npm run preview   # sirve dist/
```

## Pruebas

```bash
npm test                          # unitarias (vitest + happy-dom)
npx playwright install chromium   # una vez
npm run test:e2e                  # end-to-end en Chromium (Playwright)
```

`test:e2e` compila en modo preview con `tests/fixtures/site.sample.json`, lo sirve con `vite preview` y recorre la página a 360 px y 1280 px: armar un pedido, el enlace de WhatsApp con el detalle y el total, vaciar, el menú móvil (toque y Escape), que nada desborde a lo ancho, que la barra del pedido no tape el final de la página y axe sin fallas graves. Corre en CI en cada PR a `dev`.

## Deploy (Cloudflare Pages)

Publicado en https://rikomenu.kukustudio.com.co/ (también https://rikoperros-menu.pages.dev/).

- Proyecto Cloudflare Pages: `rikoperros-menu` (cuenta KUKU), direct upload (sin build en Cloudflare).
- DNS: CNAME `rikomenu` -> `rikoperros-menu.pages.dev` con proxy.

Para actualizar: fusionar `dev` en `main`. `.github/workflows/deploy-prod.yml` se dispara con cada push a `main`, corre los tests, compila sin `PUBLIC_ENV` (falla si el build trae noindex o PREVIEW) y publica con `wrangler pages deploy --project-name=rikoperros-menu --branch=main`. Usa los mismos secretos que el deploy de dev.

Subida manual, solo como respaldo:

1. `npm ci && npm run build`
2. En el proyecto `rikoperros-menu`: "Create deployment" y subir `dist/`.

Si se sube como zip, crearlo con `tar -a -c -f menu.zip -C dist .` (rutas con `/`). No usar `Compress-Archive` de PowerShell 5.1: mete rutas con `\` y rompe `/assets`.

## Ambientes (main vs dev)

| Rama | Ambiente | Build | Destino |
|---|---|---|---|
| `main` | Produccion | `npm run build` | Cloudflare Pages `rikoperros-menu`, rama `main` (automatico en cada push a `main`, ver Deploy) |
| `dev` | Pruebas | `PUBLIC_ENV=preview npm run build` | Cloudflare Pages `rikoperros-menu`, rama `dev`: https://dev.rikomenu.kukustudio.com.co (automatico en cada push a `dev`) |

`PUBLIC_ENV=preview` marca el build como no productivo. Con esa variable el build:

- agrega `<meta name="robots" content="noindex, nofollow">` y una etiqueta visible "PREVIEW" (esquina inferior izquierda);
- emite `_headers` con `X-Robots-Tag: noindex, nofollow` (Cloudflare Pages lo aplica) y un `robots.txt` con `Disallow: /`;
- omite `sitemap.xml`.

Sin la variable (o con otro valor) el build es identico al de produccion: nada de lo anterior aparece. Se puede probar en local con `PUBLIC_ENV=preview npm run build && npm run preview`.

CI (`.github/workflows/ci.yml`): en PR hacia `dev` corre tests y compila ambos modos, verificando que produccion no tenga noindex ni PREVIEW y que preview si.

### Deploy de dev

`.github/workflows/deploy-dev.yml` se dispara solo con push a `dev`, compila en modo preview y publica con `wrangler pages deploy --project-name=rikoperros-menu --branch=dev`. Como la rama de produccion del proyecto es `main`, Cloudflare lo publica como preview y produccion no cambia.

- URL de pruebas: https://dev.rikomenu.kukustudio.com.co (dominio propio del proyecto Pages, CNAME a `dev.rikoperros-menu.pages.dev`).
- Secretos de repo: `CLOUDFLARE_API_TOKEN` (token con solo Cloudflare Pages: Edit) y `CLOUDFLARE_ACCOUNT_ID`.
- Variable opcional `DEV_SITE_DATA` (p. ej. `tests/fixtures/site.sample.json`) para ver el menu con datos de ejemplo en dev.

Produccion se publica sola desde `main` (ver Deploy). No se usa Vercel.

## Contenido

Todo el contenido de negocio vive en `src/data/site.json` (tipos documentados en `src/js/site-utils.js`). No hay que tocar HTML:

- `whatsapp.number` en E.164 (`+573001234567`): sin número válido el botón "Pedir ahora" se oculta.
- `categories[].items[]`: con `price` (COP enteros) aparece el botón "Agregar" y el pedido se arma en el mensaje de WhatsApp.
- Una sección sin datos (menú, nosotros, ubicación, contacto) se oculta sola, igual que su enlace del menú.
- Imágenes en `public/` con `imageWidth`/`imageHeight` y `imageAlt` (el build avisa si faltan).
- El build genera SEO (Open Graph, Twitter, JSON-LD `Restaurant`), `sitemap.xml`, `robots.txt` y `manifest.webmanifest` desde el mismo JSON.
- `SITE_DATA=ruta/otro.json npm run build` compila con un JSON de prueba sin tocar el real.
