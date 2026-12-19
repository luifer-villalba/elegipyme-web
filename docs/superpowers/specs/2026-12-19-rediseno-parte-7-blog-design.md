# Rediseño parte 7 · El blog

Fecha: 2026-12-19. Estado: aprobada por mí, según el pedido del dueño del 19/12 ("hacé todo de manera autónoma").

## Problema

El dueño pidió un blog del sitio con notas de Elegí Pyme (`ux-audit/ESTADO.md`, 18/12: "Posts: blog del sitio"). Hoy no hay nada. Tampoco hay notas escritas ni claims nuevos, así que un `/blog` vacío o con texto inventado rompería "nada de relleno".

## Diseño

### 1. Las notas son Markdown dentro del repo

- Carpeta `src/content/blog/`, un archivo `<id>.md` por nota. El nombre del archivo es la URL: `src/content/blog/como-buscar.md` → `/blog/como-buscar`. Solo minúsculas, números y guiones (un test lo controla). No se cambia después de publicada: los links compartidos se romperían.
- Colección `blog` en `src/content.config.ts`, con el loader `glob({ pattern: '*.md', base: './src/content/blog' })` de `astro/loaders` (Astro 7.5.2, Content Layer) y `z` de `astro/zod`, como ya usa el proyecto. El cuerpo se arma con `render(nota)` de `astro:content`.
- Frontmatter (Zod, `.strict()` para que un campo mal escrito frene el build):

  | Campo | Tipo | Obligatorio | Para qué |
  |---|---|---|---|
  | `titulo` | texto, 10 a 90 | sí | h1, `<title>`, `headline` |
  | `bajada` | texto, 40 a 200 | sí | bajada, meta description, tarjeta de la lista |
  | `fecha` | fecha `AAAA-MM-DD` | sí | orden y `datePublished` |
  | `imagen` | `image()` de Astro, archivo en `src/content/blog/imagenes/` | no | portada de la nota y og:image |
  | `imagenAlt` | texto | sí, si hay `imagen` (`refine`) | alt y og:image:alt |
  | `borrador` | booleano, por defecto `false` | no | `true`: no se publica |

  Las palabras prohibidas de `CLAUDE.md` y lo que no está en `docs/claims.md` no se controlan solos: la nota la revisa quien la escribe (el README lo dice).

### 2. Borradores: como las fichas de muestra

- En producción (`EN_PRODUCCION`), un borrador **no se arma**: ni página, ni lista, ni sitemap, ni `llms.txt`.
- Fuera de producción (dev, CI, preview) el borrador sí se arma para poder verlo, con `noindex`, `data-borrador` en el `article` y una píldora "Borrador: no sale en el sitio". Nunca entra al sitemap, a `llms.txt` ni al pie, ni siquiera fuera de producción.
- `validate:build` frena si un build de producción trae una página con `data-borrador`, si un borrador no tiene `noindex` o si aparece en el sitemap o en `llms.txt` (mismo patrón que `data-muestra`).
- Helper `src/lib/blog.ts` con funciones puras (testeables sin Astro): `notasVisibles(notas, { produccion })` (sin borradores en producción) y `notasPublicadas(notas)` (nunca borradores), las dos ordenadas por fecha, la más nueva primero (empate: por id). Más `notasDelBlog()` que lee la colección con `getCollection('blog')` y devuelve las dos listas.

### 3. `/blog`: la lista, solo si hay notas

- Ruta `src/pages/blog/[...lista].astro` con `getStaticPaths` que devuelve `[{ params: { lista: undefined } }]` solo si `notasVisibles` no está vacía; si no, `[]` y **la página no existe** (una `index.astro` se armaría siempre, vacía).
- Superficie papel; `Encabezado` con volanta "Blog", titular "Notas de <b>Elegí Pyme</b>" y bajada "Cómo usar el directorio y novedades del sitio." (todo afirmable sin claims nuevos).
- Una tarjeta por nota (`.tarjeta`, radio grande, sombra): imagen si hay, fecha (`Intl.DateTimeFormat('es-PY', { day: 'numeric', month: 'long', year: 'numeric' })` en `<time datetime>`), título en `.h2` y la bajada; toda la tarjeta es el link "Leé la nota". Una columna a 360 px, dos desde `md`.
- JSON-LD `Blog` (`name`, `url`, `inLanguage: es-PY`, `publisher` → `#organizacion`, `blogPost` con `headline`, `url`, `datePublished` de cada nota publicada).
- `Migas`: Inicio → Blog.

### 4. `/blog/<id>`: la nota

- Ruta `src/pages/blog/[nota].astro`, una página por nota visible.
- `Migas` (Inicio → Blog → título), `Encabezado nivel="h1"` con volanta = fecha y bajada = `bajada`, imagen (si hay) con radio grande, y el cuerpo dentro de `.nota` (texto Manrope, ancho de lectura ~65ch, h2/h3 en Bricolage, links en `accion` subrayados, listas con viñeta). Las clases van en `src/styles/global.css`; no se suma `@tailwindcss/typography`.
  - **Cambio a propósito (revisión, 19/12/2026):** la fecha no va como volanta sino en el slot de `Encabezado`, debajo de la bajada (`<time datetime>` en texto chico). Se lee mejor así: primero el título y de qué trata, después cuándo se escribió. Y el titular de la nota no lleva `<b>` (sin `fuerte`): es el `titulo` libre del frontmatter y no hay forma pareja de elegir qué parte resaltar.
- Al final, una banda con el CTA "Buscá una pyme" (`/buscar`) y "Quiero mi ficha gratis" (`/sumate`): nada nuevo que afirmar.
- `Base` con `titulo`, `descripcion = bajada`, `imagen` (la URL final de la imagen optimizada) e `imagenAlt`, `tipo` nuevo `'article'` y `noindex` si es borrador.
- JSON-LD `BlogPosting` desde `jsonLdNota(nota)` en `src/lib/schema.ts`: `headline`, `description`, `datePublished`, `url`, `mainEntityOfPage`, `inLanguage`, `author` y `publisher` → `#organizacion`, `image` si hay.

### 5. Pie, sitemap, `llms.txt` y slug reservado

- Pie (`Base.astro`): link "Blog" después de "Prensa", **solo si `notasPublicadas` no está vacía** (como `hayCiudades`). Fuera de producción tampoco cuenta los borradores.
- `sitemap.xml.ts`: `/blog` y `/blog/<id>` solo con notas publicadas.
- `llms.txt` (`textoLlms` recibe `notas`): sección `## Blog` con `- [título](url): bajada`, solo si hay publicadas.
- `blog` entra a `SLUGS_RESERVADOS` (`src/data/slugs-reservados.ts`): un socio no puede tomarlo y el panel le propone otro. Hoy ninguna ficha usa `blog` (ejemplo y muestra revisados), así que no hace falta redirección en `src/data/redirecciones.json`.

### 6. Contenido de arranque

Una sola nota, **`borrador: true`**: `src/content/blog/como-encontrar-una-pyme.md`, "Cómo encontrar una pyme y escribirle directo". Solo afirma lo que está en `docs/claims.md`: buscás por lo que necesitás, el buscador entiende sinónimos y te sugiere si le errás a una letra, le escribís directo por WhatsApp sin intermediarios, no hace falta registrarse, es gratis para siempre para cualquier pyme y lo que carga una pyme se revisa antes de publicarse. Sin números ni testimonios. Así el sitio de producción no muestra `/blog` ni el link del pie hasta que el dueño apruebe una nota y le saque el `borrador`.

### 7. Qué no cambia

Fichas, buscador, analítica (las notas no mandan eventos nuevos), islas (el blog no lleva JS), portadas, datos abiertos de fichas.

## Decisión nueva (D-050, copiada a `docs/decisiones.md` en el cierre)

| # | Decisión | Por qué |
|---|---|---|
| D-050 | **El blog son notas en Markdown dentro del repo** (`src/content/blog/`), con frontmatter `titulo`, `bajada`, `fecha`, `imagen` y `imagenAlt` opcionales y `borrador`. `/blog`, el link del pie, el sitemap y `llms.txt` muestran el blog solo cuando hay al menos una nota publicada; los borradores se ven fuera de producción con `noindex` y nunca salen en producción (ni la página ni su imagen). `blog` queda reservado como slug. La primera nota queda en borrador hasta que el dueño la apruebe. | Sin notas aprobadas, un `/blog` vacío sería relleno. Markdown en el repo no necesita panel ni base: cada nota pasa por git y la revisión de siempre, igual que los claims. |

## Pruebas

- `tests/blog.test.ts`: orden por fecha; `notasVisibles` sin borradores en producción y con ellos fuera; `notasPublicadas` nunca con borradores; `jsonLdNota` con `@type: BlogPosting` y los campos de arriba, con y sin imagen; el esquema rechaza `imagen` sin `imagenAlt` y un campo de más; todo archivo de `src/content/blog/` tiene nombre en minúsculas, números y guiones; la nota de arranque es borrador.
- `tests/datos-abiertos.test.ts`: `textoLlms` sin notas no tiene `## Blog`; con una nota, la lista.
- `validate:build`: borrador en producción, sin `noindex`, en el sitemap o en `llms.txt` → error.
- Capturas de `/blog` y de la nota de arranque (build local, que no es de producción) a 390 y 1440.
