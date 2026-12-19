# Plan · Rediseño parte 7 · El blog

Spec: `docs/superpowers/specs/2026-12-19-rediseno-parte-7-blog-design.md`.

Cada tarea la hace un agente nuevo. Antes de empezar: leé `CLAUDE.md` y la spec. Leé los archivos largos por partes (`grep -n`, `sed -n`). Al terminar cada tarea: `pnpm lint && pnpm check && pnpm test` en verde y commit en `dev` con mensaje en voseo.

## Tareas

- [x] **T1 Colección, helper y nota de arranque.**
  - `src/lib/blog.ts` (nuevo): `esquemaNota(image)` (fábrica del Zod `.strict()` de la spec, con el `refine` de `imagenAlt`; recibe el helper `image` para que el test pase uno falso), tipo `Nota` (`id` + `data`), `ordenar`, `notasVisibles(notas, { produccion })`, `notasPublicadas(notas)`, `ID_VALIDO = /^[a-z0-9]+(?:-[a-z0-9]+)*$/` y `notasDelBlog()` (usa `getCollection('blog')` y `EN_PRODUCCION` de `src/config.ts`; devuelve `{ visibles, publicadas }`).
  - `src/content.config.ts`: suma `blog: defineCollection({ loader: glob({ pattern: '*.md', base: './src/content/blog' }), schema: ({ image }) => esquemaNota(image) })`. Confirmá la firma de `glob` y del `schema` en `node_modules/astro` (7.5.2) antes de escribirla.
  - `src/content/blog/como-encontrar-una-pyme.md` (nuevo) con `borrador: true` y el texto de la sección 6 de la spec: solo hechos de `docs/claims.md`, voseo, sin palabras prohibidas.
  - `src/data/slugs-reservados.ts`: suma `'blog'`.
  - Test `tests/blog.test.ts`: orden, visibles/publicadas, esquema (falta `imagenAlt`, campo de más, válido), nombres de archivo de `src/content/blog/*.md` con `ID_VALIDO`, la nota de arranque es borrador, `'blog'` está en `SLUGS_RESERVADOS`.

- [x] **T2 Páginas y estilo.**
  - `src/lib/schema.ts`: `jsonLdNota(nota, imagenUrl?)` (`BlogPosting`) y `jsonLdBlog(notas)` (`Blog`), con los campos de la spec. Tests en `tests/blog.test.ts` (con y sin imagen).
  - `src/layouts/Base.astro`: `tipo` acepta `'article'`.
  - `src/pages/blog/[...lista].astro` (nuevo): `getStaticPaths` devuelve `[{ params: { lista: undefined } }]` solo si hay notas visibles. Lista de tarjetas según la sección 3 de la spec.
  - `src/pages/blog/[nota].astro` (nuevo): una página por nota visible, sección 4 de la spec; `noindex` y `data-borrador` en el `article` si es borrador, con la píldora "Borrador: no sale en el sitio". La URL de la imagen con `getImage` de `astro:assets`.
  - `src/styles/global.css`: clase `.nota` para el cuerpo en Markdown (párrafos, h2/h3 Bricolage, listas, links `accion` subrayados, ancho ~65ch).
  - Verificá: `pnpm build` y que `dist/blog/index.html` y `dist/blog/como-encontrar-una-pyme/index.html` existen (build local, no de producción) y que con `CF_PAGES=1 CF_PAGES_BRANCH=main pnpm build` (sin D1 se usan las fichas de ejemplo; si `PERMITIR_EJEMPLO` lo frena, probalo con `notasVisibles` en el test y anotalo) no existe `dist/blog/`.

- [x] **T3 Pie, sitemap y `llms.txt`.**
  - `src/layouts/Base.astro`: link "Blog" en el pie, después de "Prensa", solo si `publicadas.length > 0`.
  - `src/pages/sitemap.xml.ts`: `/blog` y `/blog/<id>` de las publicadas.
  - `src/lib/datos-abiertos/llms.ts`: `textoLlms` recibe `notas` (opcional, por defecto `[]`) y suma `## Blog` con `- [título](SITE_URL/blog/id): bajada` solo si hay; `src/pages/llms.txt.ts` le pasa las publicadas.
  - Tests en `tests/datos-abiertos.test.ts`: sin notas no hay `## Blog`; con una, el link y la bajada.

- [x] **T4 `validate:build` y README.**
  - `scripts/validate-build.mjs`: igual que `data-muestra`, para `data-borrador`: error si `info.produccion`, si falta `noindex`, si la ruta está en `sitemap.xml` o en `llms.txt`. Sumalo a la lista de controles del comentario de arriba. Probalo a mano: build local (pasa) y un `dist` armado a mano o con `DIST_DIR` donde el sitemap trae el borrador (frena).
  - `README.md`: sección nueva "## Escribir una nota del blog" antes de "## Estructura": dónde va el archivo, el nombre es la URL y no se cambia, tabla del frontmatter, imágenes en `src/content/blog/imagenes/`, `borrador: true` para que no salga, cómo verla (`pnpm dev` → `/blog/<id>`), y que la nota solo afirma lo de `docs/claims.md` y no usa las palabras prohibidas de `CLAUDE.md`. Sumá `src/content/blog/` a "Estructura" y a "Dónde está cada cosa" de `CLAUDE.md`.

- [x] **T5 Verificación y cierre.**
  - `pnpm lint && pnpm check && pnpm test && pnpm build && pnpm validate:build` en verde.
  - Capturas a 390 y 1440 de `/blog` y `/blog/como-encontrar-una-pyme` (build local) en `ux-audit/capturas/despues-parte-7/`. Revisá a 360 px que nada se desborde.
  - Copiá la decisión de la spec a `docs/decisiones.md` con el **próximo número libre en ese momento** (otras partes también proponen D-0XX) y corregí el número en la spec.
  - `ROADMAP.md`: parte 7 hecha, con un ticket `EP-` nuevo (próximo libre). `REPORTE.md`: qué se hizo y que la primera nota espera el OK del dueño para sacarle el `borrador`.
  - Marcá las tareas de este plan y anotá el avance abajo.

## Avance

- 19/12: T1 a T4 hechas (2aa9aa5, bfefd44, e25b20c, c175544) y los arreglos de la revisión (bda18d4).
- 19/12: T5 hecha. Cadena y e2e en verde, la decisión pasó a D-050, capturas a 360 y 1440 (el pedido del cierre cambió 390 por 360) y prueba a mano con la nota publicada en modo normal y de producción. La primera nota sigue en borrador hasta que el dueño la apruebe.
