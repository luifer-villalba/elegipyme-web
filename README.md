# Entre Pymes

> Antes se llamaba Elegí Pyme; nombre reemplazado por Entre Pymes (D-058). El proyecto de Pages, la D1 y el repo siguen como `elegipyme`.

Directorio de los socios de Asomipymes: una ficha por socio con link corto, botón de WhatsApp y QR, y un buscador por lo que venden. Sitio 100 % estático (Astro + Tailwind 4), publicado en Cloudflare Pages.

## Correrlo en tu compu

Necesitás Node 22.12 o más nuevo y pnpm (`corepack enable` lo instala).

```bash
pnpm install
```

```bash
pnpm dev
```

Abrí http://localhost:4321. Sin las variables de D1 usa las fichas de ejemplo (`src/data/fichas-ejemplo.json`).

Controles (los mismos que corre el CI):

```bash
pnpm lint && pnpm check && pnpm test
```

```bash
pnpm build && pnpm validate:build
```

Pruebas de punta a punta a 360 px (Playwright contra `wrangler pages dev` con D1 y R2 locales en `.wrangler/e2e`; no toca Cloudflare):

```bash
pnpm exec playwright install chromium   # la primera vez
pnpm test:e2e
```

En WSL, si Chromium pide `libasound.so.2`, pasá la carpeta con `E2E_LD_LIBRARY_PATH=/ruta pnpm test:e2e`.

- `lint`: Biome.
- `check`: tipos de Astro y TypeScript.
- `test`: buscador, esquema de la ficha, carga desde D1, migraciones y socios al azar.
- `validate:build`: sobre `dist/`, sin links internos rotos, sin fichas con campos vacíos, slugs únicos, og:image y JSON-LD correctos.

## De dónde salen las fichas

Las pymes se cargan por el formulario de alta (fase 1) y quedan en la base D1 de Cloudflare. El build lee **solo las fichas aprobadas** con un token de solo lectura y nunca lee la tabla de datos privados.

- Sin `CF_ACCOUNT_ID`, `D1_DATABASE_ID` ni `D1_TOKEN_LECTURA`, el build usa `src/data/fichas-ejemplo.json` (200 fichas de prueba).
- Con las tres, lee D1. Con algunas sí y otras no, **el build falla** y dice cuál falta.
- En el build de producción de Cloudflare (rama `main`), sin D1 **el build falla** en vez de publicar las de ejemplo. Si es a propósito, cargá `PERMITIR_EJEMPLO=1`.
- Si D1 no responde, devuelve un error o una ficha no pasa el esquema, **el build falla** y queda publicado el sitio anterior. Nunca se publican las fichas de ejemplo en su lugar.

Cómo crear la base y el token: [`docs/cloudflare-alta.md`](docs/cloudflare-alta.md). La forma de la ficha está en `src/lib/ficha/esquema.ts`.

Para probar la base en tu compu: `pnpm d1:migrar:local` (queda en `.wrangler/`, que no se sube).

**Nunca se publican** los datos de contacto, RUC, cédula ni razón social: viven en la tabla `privados`, que el build no lee, y `validate:build` frena si alguna de esas claves aparece en `dist/`.

## Links cortos y QR impresos

El link de cada socio es `elegipyme.org/<slug>`, y el QR del cartel apunta ahí. Para que un QR impreso no se rompa nunca:

- El slug sale del nombre. Si dos socios se llaman igual, el segundo lleva la ciudad (`-nemby`) o un número.
- El slug se fija al aprobar la ficha y no cambia aunque cambie el nombre.
- Si un slug cambia igual, agregá la redirección en `src/data/redirecciones.json` (`"viejo": "nuevo"`).
- Como red de seguridad, en cada deploy se compara con los slugs publicados: si falta alguno sin redirección, manda a la búsqueda por el nombre y avisa en el log.

Los slugs que chocan con rutas del sitio (`buscar`, `rubro`, `sumate`, `pedido`, `api`…) están en `SLUGS_RESERVADOS` de `src/config.ts`. Si una ficha tiene uno, el build falla: cambiale el slug en la base.

## Publicar en Cloudflare Pages

1. **Workers & Pages → Create → Pages → Connect to Git**, elegí este repo.
2. Configuración del build:
   - Framework preset: **Astro**
   - Build command: `pnpm build && pnpm validate:build`
   - Build output directory: `dist`
3. Variables de entorno (Production): `PUBLIC_SITE_URL`, `CF_ACCOUNT_ID`, `D1_DATABASE_ID`, `D1_TOKEN_LECTURA`, `PEDIDO_FORM_URL`, `SIGNUP_FORM_URL`, `PUBLIC_CF_ANALYTICS_TOKEN` y `NODE_VERSION=22`.
4. Dominio: **Custom domains** → `elegipyme.org`.

### Deploy diario

Las fichas aprobadas cambian sin que cambie el código, así que un GitHub Action recompila el sitio todos los días (`.github/workflows/deploy-diario.yml`).

1. En Cloudflare Pages: **Settings → Builds → Deploy hooks**, creá uno para la rama de producción y copiá la URL.
2. En GitHub: **Settings → Secrets and variables → Actions**, creá el secreto `CF_DEPLOY_HOOK_URL` con esa URL.
3. Opcional: el secreto `NTFY_TOPIC` con un tema de ntfy.sh para recibir un aviso si el disparo falla.

Para forzar un deploy: pestaña **Actions → Deploy diario → Run workflow**. Para ver qué versión está publicada: `https://elegipyme.org/build-info.json` (commit y fecha).

### Analítica

- **Visitas**: Cloudflare Web Analytics. Creá el sitio en **Analytics & Logs → Web Analytics** y poné el token en `PUBLIC_CF_ANALYTICS_TOKEN`.
- **Eventos** (clics en WhatsApp y búsquedas sin resultados): Web Analytics no registra eventos propios, así que van por **Zaraz**. En el dominio: **Zaraz → Tools → Add new tool** (por ejemplo Google Analytics 4) y activá Zaraz. El sitio llama a `zaraz.track('whatsapp', { socio, origen })` y `zaraz.track('busqueda_sin_resultados', { termino })`. Sin Zaraz, no se manda nada y el sitio anda igual.

### Formularios

`PEDIDO_FORM_URL` y `SIGNUP_FORM_URL` son links a formularios (Google Forms, por ejemplo). Si falta uno, su llamado no se muestra.

El formulario propio de alta (`/sumate/cargar`) se ofrece en `/sumate` cuando está `PUBLIC_TURNSTILE_SITE_KEY`; `PUBLIC_WHATSAPP_AYUDA` suma el botón de ayuda. Ver `docs/cloudflare-alta.md`.

### Panel

Las altas se revisan en `/admin`, detrás de Cloudflare Access (`ACCESS_EQUIPO`, `ACCESS_AUD`, `ACCESS_EMAILS`). Aprobar llama al Deploy Hook (`DEPLOY_HOOK_URL`) para publicar. Ver `docs/cloudflare-alta.md`, sección 7.

## Agregar sinónimos

Editá `src/data/sinonimos.json`:

- `sinonimos`: grupos que valen lo mismo en las dos direcciones. `["joyas", "bijouterie", "alhajas"]`: buscar cualquiera encuentra los tres.
- `alias`: en una sola dirección. `"aritos": ["aros"]` hace que "aritos" busque "aros", pero no al revés. Sirve también para frases (`"estudio jurídico"`).
- `relacionados`: no son lo mismo, pero sirven. Salen aparte en "También te puede servir".

Escribí en minúscula; los acentos y los plurales no importan. Después corré `pnpm test`.

## Agregar un rubro

En `src/data/rubros.ts`, sumá un objeto a `RUBROS`:

```ts
{ slug: 'mascotas', nombre: 'Mascotas', corto: 'Mascotas', color: '#5A5E3A', trama: 'huellas', icono: '…', alias: ['Veterinaria'] }
```

- `slug`: va en la URL (`/rubro/mascotas`).
- `color`: fondo de la portada. Tiene que ser vivo, distinto de los demás y dejar legible el texto blanco. Cada rubro tiene además su `claro`, para fondos suaves (ver `src/data/rubros.ts`).
- `trama`: el dibujo de la portada. Agregá el dibujo en `tramas` (un SVG de 120×120, en blanco) o reusá una.
- `icono`: un path SVG de 24×24 con trazo.
- `alias`: nombres con los que viene en la planilla.

Para que aparezca en la portada, sumá el slug a `RUBROS_INICIO` en `src/config.ts`.

## Redes sociales

Están en `src/data/redes.ts`. Para sumar una (por ejemplo YouTube): agregá la columna a la planilla y un objeto a `REDES` con la columna, la URL base, los dominios aceptados y el ícono.

## Escribir una nota del blog

Cada nota es un archivo Markdown en `src/content/blog/`. El nombre del archivo es la URL: `como-encontrar-una-pyme.md` sale en `/blog/como-encontrar-una-pyme`. Una vez publicada, no le cambies el nombre (rompés los links que ya circulan).

Arriba de todo va el frontmatter:

```md
---
titulo: Cómo encontrar una pyme y escribirle directo
bajada: Buscás lo que necesitás, elegís una pyme y le escribís por WhatsApp.
fecha: 2026-12-19
borrador: true
---
```

| Campo | Obligatorio | Qué es |
| --- | --- | --- |
| `titulo` | sí | El titular, de 10 a 90 letras. |
| `bajada` | sí | Una o dos frases que resumen la nota, de 40 a 200 letras. Sale en la lista y en los buscadores. |
| `fecha` | sí | Fecha de la nota, `AAAA-MM-DD`. |
| `imagen` | no | Portada de la nota y la imagen al compartirla. El archivo va en `src/content/blog/imagenes/` (por ejemplo `imagen: ./imagenes/portada.jpg`). |
| `imagenAlt` | si hay `imagen` | Qué se ve en la imagen, para quien no la ve. |
| `borrador` | no | `true` para que la nota no salga en producción. Se ve en local con `noindex` y no entra al sitemap, al pie ni a `llms.txt`. |

Para verla, corré `pnpm dev` y abrí `/blog/<nombre-del-archivo>`. Cuando esté aprobada, sacale `borrador: true`.

La nota solo afirma lo que está en `docs/claims.md` y no usa las palabras prohibidas de `CLAUDE.md`. `pnpm validate:build` frena si un borrador llega a producción, al sitemap o a `llms.txt`.

## Estructura

```
src/
  config.ts         variables de entorno y constantes
  content.config.ts loader de las fichas y de las notas del blog (Content Layer + Zod)
  content/blog/     notas del blog en Markdown (el nombre del archivo es la URL)
  data/             rubros, sinónimos, redes, fichas de ejemplo, redirecciones
  lib/ficha/        esquema de la ficha, limpieza, lectura de D1 y vista
  lib/alta/         recibir solicitudes: imágenes, chequeos, nivel y guardado en D1
  lib/alta/panel/   el panel: acceso, estados, acciones, publicación, mensajes
  lib/alta/formulario/  lógica del formulario de alta sin DOM: pasos, borrador, vista previa, envío
  lib/              buscador, portadas, QR, vCard
  islands/          el poco JS que corre en el navegador
  islands/formulario/   la isla de /sumate/cargar (logo, fotos, horarios, captcha)
  islands/panel/        la isla de /admin (cola, revisión, edición)
  components/ layouts/ pages/
  styles/           tokens.css (únicos colores del sitio) y global.css
functions/          Cloudflare Pages Functions (POST /api/solicitudes, /api/admin/*)
migrations/         tablas de D1 (fichas, privados, eventos, envíos, padrón)
scripts/            controles de tokens, contraste, redirecciones y build
tests/              Vitest
```
