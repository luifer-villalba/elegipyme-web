# Plan · Rediseño parte 4 · "Qué es Elegí Pyme" y fuentes para IA

Spec: `docs/superpowers/specs/2026-12-19-rediseno-parte-4-que-es-design.md`.

Cada tarea la hace un agente nuevo: leé `CLAUDE.md` y la spec antes de tocar nada. Un commit por tarea, en `dev`, en voseo.

## Tareas

- [x] **T1 Contenido único y slug reservado.**
  - Nuevo `src/data/que-es.ts`: exporta `HECHOS` (movido tal cual desde `src/pages/prensa.astro`) y `PREGUNTAS` (`{ id, emoji, pregunta, respuesta }[]`) con las cinco filas de la tabla de la spec. Usá `GRATIS` y `SITE_NAME` de `src/config.ts` y `LICENCIA.nombre` de `src/lib/datos-abiertos/ficha-publica.ts` en vez de repetir el texto. Dejá los dos `TODO` de la spec (quién lo hace, D-045; plazo de publicación).
  - `src/pages/prensa.astro` importa `HECHOS` de `que-es.ts` (sin cambiar lo que se ve todavía).
  - `'que-es'` en `src/data/slugs-reservados.ts`.
  - Test nuevo `tests/que-es.test.ts`: ids únicos, ningún texto vacío, ninguna palabra prohibida de `CLAUDE.md` ni "—", "Sin datos", "Próximamente".
  - Verificá: `pnpm test -- que-es` y `pnpm check`.

- [x] **T2 JSON-LD de `/que-es`.**
  - `src/lib/schema.ts`: extraé el nodo `Organization` de `jsonLdSitio()` a una función o constante; sumale `subjectOf: { '@type': 'AboutPage', url: SITE_URL + '/que-es' }`. Nueva `jsonLdQueEs(fecha: Date)` con `@graph`: ese `Organization`, `AboutPage`, `FAQPage` (de `PREGUNTAS`) y `Dataset` (licencia `LICENCIA.url`, `dateModified` con `fechaIso`, `distribution` con `/datos/fichas.json` y `/llms-full.txt`).
  - `tests/schema.test.ts`: los casos de la spec (tipos presentes, cantidad de preguntas, licencia, `fichas.json` en `distribution`, mismo `Organization` que `jsonLdSitio()`).
  - Verificá: `pnpm test -- schema` y `pnpm check`.

- [x] **T3 Página `/que-es`.**
  - Nuevo `src/pages/que-es.astro` según la sección 2 de la spec: `Base` con `jsonLd={jsonLdQueEs(FECHA_BUILD)}`, `Migas`, `Encabezado`, tarjetas de preguntas con `id` y `aria-labelledby`, bloque de datos abiertos con `cabeceraCita(FECHA_BUILD)` y botones, `LlamadoSumate`. Superficies: `banda-oscura` → `bg-superficie` → `bg-gris`. Emoji con `aria-hidden="true"` y siempre con texto al lado.
  - `src/pages/sitemap.xml.ts`: `'/que-es'` en las rutas fijas.
  - Verificá: `pnpm build && pnpm validate:build`; abrí `dist/que-es/index.html` y mirá que el JSON-LD esté y que no haya secciones vacías. Captura rápida a 360 px.

- [x] **T4 Enlaces: pie, inicio, `/prensa` y `llms.txt`.**
  - `src/layouts/Base.astro`: "Qué es Elegí Pyme" primero en la `nav` del pie (`pie-link`).
  - `src/pages/index.astro`: link `.enlace` "Qué es Elegí Pyme" debajo de la lista de pasos (sección `titulo-pasos`), con `min-h-11`.
  - `src/pages/prensa.astro`: debajo de la lista de hechos, link "Más sobre qué es Elegí Pyme" a `/que-es`.
  - `src/lib/datos-abiertos/llms.ts`: función `seccionQueEs()` que arma `## Qué es Elegí Pyme`, el link a `${SITE_URL}/que-es` y una línea por pregunta (`- ${pregunta} ${respuesta}`); va en `textoLlms` después de la línea de licencia y en `textoLlmsCompleto` antes de las fichas.
  - `tests/datos-abiertos.test.ts`: los dos textos traen `(${SITE_URL}/que-es)` y cada pregunta de `PREGUNTAS`. Revisá que los tests existentes de `llms.txt` sigan pasando sin tocarles las expectativas.
  - Verificá: `pnpm test -- datos-abiertos`, `pnpm build && pnpm validate:build` (revisa que los links de `llms*.txt` existan).

- [x] **T5 Verificación y cierre.**
  - Cadena: `pnpm lint && pnpm check && pnpm test && pnpm build && pnpm validate:build` (salidas con `tail`).
  - Capturas a 390 y 1440 en `ux-audit/capturas/despues-parte-4/`: `/que-es` (pliegue y página entera), el pie y la sección de pasos del inicio. Servidor estático local sobre `dist/`, Chromium de Playwright, como en las partes anteriores.
  - Copiá D-044 y D-045 a `docs/decisiones.md` (con los próximos números libres si ya se usaron) bajo "2026-12-19 · Qué es Elegí Pyme".
  - `ROADMAP.md`: parte 4 hecha; `REPORTE.md`: qué se hizo y lo que espera al dueño (frase de "quién lo hace", D-045).
  - Marcá acá las tareas y anotá el avance.

## Avance

- T1 hecha: `src/data/que-es.ts` (HECHOS y PREGUNTAS), `/prensa` lee HECHOS, `que-es` reservado, `tests/que-es.test.ts`.
- T2 hecha: `organizacionLd()` (con `subjectOf` → AboutPage `/que-es`) compartida por `jsonLdSitio()` y la nueva `jsonLdQueEs(fecha)`; tests en `tests/schema.test.ts`.
- T3 hecha: `src/pages/que-es.astro` (banda oscura → preguntas en tarjetas con ancla → datos abiertos con `cabeceraCita` → `LlamadoSumate`), JSON-LD `jsonLdQueEs(FECHA_BUILD)`, `/que-es` en el sitemap. Captura a 360 px pendiente para T5 (Chromium no arrancó en el entorno del agente).
- T4 hecha: link a `/que-es` primero en el pie, debajo de los pasos del inicio y debajo de los hechos de `/prensa`; `seccionQueEs()` en `llms.txt` (después de la licencia) y en `llms-full.txt` (antes de las fichas). El test de las secciones `##` de `llms-full.txt` ahora espera también `## Qué es Elegí Pyme` primero.
- T5 hecha: cadena en verde (566 tests, 670 páginas, validate:build OK); D-044 y D-045 en `docs/decisiones.md`, dos filas en `docs/claims.md`, ROADMAP y REPORTE. Capturas sin verificar: Chromium no arranca (falta `libasound.so.2` del sistema).
