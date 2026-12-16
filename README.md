# Elegí Pyme

Directorio de los socios de Asomipymes: una ficha por socio con link corto, botón de WhatsApp y QR, y un buscador por lo que venden. Sitio 100 % estático (Astro + Tailwind 4), publicado en Cloudflare Pages.

## Correrlo en tu compu

Necesitás Node 22.12 o más nuevo y pnpm (`corepack enable` lo instala).

```bash
pnpm install
```

```bash
pnpm dev
```

Abrí http://localhost:4321. Sin `SHEET_CSV_URL` usa `src/data/socios-ejemplo.csv`.

Controles (los mismos que corre el CI):

```bash
pnpm lint && pnpm lint:tokens && pnpm check && pnpm test
```

```bash
pnpm build && pnpm validate:build
```

- `lint`: Biome.
- `lint:tokens`: ningún color fuera de los tokens y todos los pares de texto/fondo con contraste AA.
- `check`: tipos de Astro y TypeScript.
- `test`: buscador, carga de la planilla y socios al azar.
- `validate:build`: sobre `dist/`, sin links internos rotos, sin fichas con campos vacíos, slugs únicos, og:image y JSON-LD correctos.

## Conectar la planilla

1. En Google Sheets: **Archivo → Compartir → Publicar en la Web**, elegí la pestaña de socios y el formato **CSV**. Copiá la URL.
2. Copiá `.env.example` a `.env` y pegala en `SHEET_CSV_URL`.

Columnas que lee (el orden no importa, los nombres sí):

| Columna | Uso |
|---|---|
| Nombre | Obligatoria. De acá sale el slug. |
| Rubro | Rubro del sitio de Asomipymes. Se usa si falta "Rubro Elegí Pyme". |
| Rubro Elegí Pyme | Rubro del directorio (nombre o slug de `src/data/rubros.ts`). |
| Especialidad, Descripción, Descripción larga, Servicios | Servicios separados por coma. Pesan en el buscador. |
| Ciudad, Barrio | |
| Teléfono / WhatsApp | Acepta 0981…, 595981…, con espacios o guiones, dos números juntos. |
| Email, Web, Instagram, Facebook, TikTok | Las redes aceptan el link o el @usuario. |
| Años, Destacada | Destacada: "Sí" o "x". |
| Logo, Foto (URL) | Links https. Con foto, la foto es la portada; si no, se genera una. |
| Catalogo, Beneficio socios | Opcionales. |
| Ficha en el sitio | Link a la ficha en asomipymes.org.py ("Ver en Asomipymes"). |
| Estado | Se publica todo menos "Rechazado". Para publicar solo "Aprobado", cambiá `SOLO_APROBADAS` en `src/config.ts`. |
| Slug | Opcional. Fija el link corto (ver abajo). |

**Nunca se muestran**: RUC, Contacto, Notas ni Fuente. Pueden estar en la planilla; el sitio no las lee.

Si la planilla no responde o devuelve otra cosa que un CSV, **el build falla** y queda publicado el sitio anterior. Nunca se publica el CSV de ejemplo en su lugar.

Los avisos de datos (teléfono que no se entiende, rubro no reconocido, red social mal cargada) salen en el log del build como `[WARN]`.

## Links cortos y QR impresos

El link de cada socio es `elegipyme.org/<slug>`, y el QR del cartel apunta ahí. Para que un QR impreso no se rompa nunca:

- El slug sale del nombre. Si dos socios se llaman igual, el segundo lleva la ciudad (`-nemby`) o un número.
- Si le cambiás el nombre a un socio que ya tiene cartel impreso, cargá el slug viejo en la columna **Slug**: el link no cambia.
- Si un slug cambia igual, agregá la redirección en `src/data/redirecciones.json` (`"viejo": "nuevo"`).
- Como red de seguridad, en cada deploy se compara con los slugs publicados: si falta alguno sin redirección, manda a la búsqueda por el nombre y avisa en el log.

Los slugs que chocan con rutas del sitio (`buscar`, `rubro`, `sumate`, `pedido`, `api`…) están en `SLUGS_RESERVADOS` de `src/config.ts`. Si un socio genera uno, el build falla: cargale un slug en la columna Slug.

## Publicar en Cloudflare Pages

1. **Workers & Pages → Create → Pages → Connect to Git**, elegí este repo.
2. Configuración del build:
   - Framework preset: **Astro**
   - Build command: `pnpm build && pnpm validate:build`
   - Build output directory: `dist`
3. Variables de entorno (Production): `PUBLIC_SITE_URL`, `SHEET_CSV_URL`, `PEDIDO_FORM_URL`, `SIGNUP_FORM_URL`, `PUBLIC_CF_ANALYTICS_TOKEN` y `NODE_VERSION=22`.
4. Dominio: **Custom domains** → `elegipyme.org`.

### Deploy diario

La planilla cambia sin que cambie el código, así que un GitHub Action recompila el sitio todos los días (`.github/workflows/deploy-diario.yml`).

1. En Cloudflare Pages: **Settings → Builds → Deploy hooks**, creá uno para la rama de producción y copiá la URL.
2. En GitHub: **Settings → Secrets and variables → Actions**, creá el secreto `CF_DEPLOY_HOOK_URL` con esa URL.
3. Opcional: el secreto `NTFY_TOPIC` con un tema de ntfy.sh para recibir un aviso si el disparo falla.

Para forzar un deploy: pestaña **Actions → Deploy diario → Run workflow**. Para ver qué versión está publicada: `https://elegipyme.org/build-info.json` (commit y fecha).

### Analítica

- **Visitas**: Cloudflare Web Analytics. Creá el sitio en **Analytics & Logs → Web Analytics** y poné el token en `PUBLIC_CF_ANALYTICS_TOKEN`.
- **Eventos** (clics en WhatsApp y búsquedas sin resultados): Web Analytics no registra eventos propios, así que van por **Zaraz**. En el dominio: **Zaraz → Tools → Add new tool** (por ejemplo Google Analytics 4) y activá Zaraz. El sitio llama a `zaraz.track('whatsapp', { socio, origen })` y `zaraz.track('busqueda_sin_resultados', { termino })`. Sin Zaraz, no se manda nada y el sitio anda igual.

### Formularios

`PEDIDO_FORM_URL` y `SIGNUP_FORM_URL` son links a formularios (Google Forms, por ejemplo). Si falta uno, su llamado no se muestra.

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
- `color`: fondo de la portada. Tiene que ser apagado, sin pasteles, distinto de los demás y con contraste AA contra el texto blanco. `pnpm lint:tokens` lo controla.
- `trama`: el dibujo de la portada. Agregá el dibujo en `tramas` (un SVG de 120×120, en blanco) o reusá una.
- `icono`: un path SVG de 24×24 con trazo.
- `alias`: nombres con los que viene en la planilla.

Para que aparezca en la portada, sumá el slug a `RUBROS_INICIO` en `src/config.ts`.

## Redes sociales

Están en `src/data/redes.ts`. Para sumar una (por ejemplo YouTube): agregá la columna a la planilla y un objeto a `REDES` con la columna, la URL base, los dominios aceptados y el ícono.

## Estructura

```
src/
  config.ts         variables de entorno y constantes
  content.config.ts loader de la planilla (Content Layer + Zod)
  data/             rubros, sinónimos, redes, CSV de ejemplo, redirecciones
  lib/              lectura del CSV, socio, buscador, portadas, QR, vCard
  islands/          el poco JS que corre en el navegador
  components/ layouts/ pages/
  styles/           tokens.css (únicos colores del sitio) y global.css
scripts/            controles de tokens, contraste, redirecciones y build
tests/              Vitest
```
