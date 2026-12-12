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

## Ambientes (main vs dev)

| Rama | Ambiente | Build | Destino |
|---|---|---|---|
| `main` | Produccion | `npm run build` | Cloudflare Pages `rikoperros-menu` (subida manual de `dist/`, ver Deploy) |
| `dev` | Pruebas | `PUBLIC_ENV=preview npm run build` | Pendiente (ver abajo) |

`PUBLIC_ENV=preview` marca el build como no productivo. Con esa variable el build:

- agrega `<meta name="robots" content="noindex, nofollow">` y una etiqueta visible "PREVIEW" (esquina inferior izquierda);
- emite `_headers` con `X-Robots-Tag: noindex, nofollow` (Cloudflare Pages lo aplica) y un `robots.txt` con `Disallow: /`;
- omite `sitemap.xml`.

Sin la variable (o con otro valor) el build es identico al de produccion: nada de lo anterior aparece. Se puede probar en local con `PUBLIC_ENV=preview npm run build && npm run preview`.

CI (`.github/workflows/ci.yml`): en PR hacia `dev` corre tests y compila ambos modos, verificando que produccion no tenga noindex ni PREVIEW y que preview si.

### Deploy de dev (pendiente de decision)

`.github/workflows/deploy-dev.yml` se dispara solo con push a `dev`, compila en modo preview y publica con `wrangler pages deploy`. Esta inactivo hasta que se defina la variable de repo `CF_PAGES_PROJECT_DEV`. Falta, en Cloudflare, uno de:

1. Proyecto Pages aparte (p. ej. `rikoperros-menu-dev`, dominio `*.pages.dev`): el aislamiento mas limpio.
2. Reusar `rikoperros-menu` con `--branch=dev`: Cloudflare lo publica como preview (`dev.rikoperros-menu.pages.dev`) sin tocar produccion mientras la rama de produccion del proyecto siga siendo `main`.

Ademas, secretos de repo `CLOUDFLARE_API_TOKEN` (permiso Pages: Edit) y `CLOUDFLARE_ACCOUNT_ID`. Produccion sigue siendo manual desde `main`.

## Contenido

Todo el contenido de negocio vive en `src/data/site.json` (tipos documentados en `src/js/site-utils.js`). No hay que tocar HTML:

- `whatsapp.number` en E.164 (`+573001234567`): sin número válido el botón "Pedir ahora" se oculta.
- `categories[].items[]`: con `price` (COP enteros) aparece el botón "Agregar" y el pedido se arma en el mensaje de WhatsApp.
- Una sección sin datos (menú, nosotros, ubicación, contacto) se oculta sola, igual que su enlace del menú.
- Imágenes en `public/` con `imageWidth`/`imageHeight` y `imageAlt` (el build avisa si faltan).
- El build genera SEO (Open Graph, Twitter, JSON-LD `Restaurant`), `sitemap.xml`, `robots.txt` y `manifest.webmanifest` desde el mismo JSON.
- `SITE_DATA=ruta/otro.json npm run build` compila con un JSON de prueba sin tocar el real.
