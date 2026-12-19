# Rediseño parte 4 · "Qué es Elegí Pyme" y fuentes para IA

Fecha: 2026-12-19. Estado: aprobada por mí, según el pedido del dueño del 19/12 ("hacé todo de manera autónoma").

## Problema

La gente llega a la ficha sobre todo desde Google o una IA y desde el buscador del sitio (`ux-audit/ESTADO.md`, respuesta 15). Una IA que cita una ficha necesita saber qué es el sitio, y una persona que llega de afuera también. Hoy eso está repartido: tres renglones en el pie, cinco viñetas en `/prensa` ("Qué es") y el resumen de `llms.txt`. No hay una página que lo diga entero, ni JSON-LD que lo describa fuera del inicio.

Ya existen `/llms.txt`, `/llms-full.txt`, `/datos/fichas.json`, `/<ficha>.md`, `robots.txt` y `/prensa` (EP-081, EP-090 a EP-096). Esta parte no los rehace: les suma una página de referencia y los enlaza.

## Qué hacemos con `/prensa`

`/prensa` ya tiene una sección "Qué es" con cinco hechos, pero es para medios: números, rubros y kit de descarga. Decisión (D-044 propuesta): **nace `/que-es`** como la página de referencia para personas e IA, y `/prensa` sigue para números y kit. Las dos leen los hechos del mismo archivo; `/prensa` reemplaza su lista por la misma lista y un link "Más sobre qué es Elegí Pyme". El texto no se escribe dos veces.

## Diseño

### 1. Una sola fuente: `src/data/que-es.ts`

- `HECHOS`: la lista corta que hoy vive en `src/pages/prensa.astro` (se mueve acá, sin cambiar el texto).
- `PREGUNTAS`: `{ id, emoji, pregunta, respuesta }[]`. La respuesta es texto plano (va también al JSON-LD y a `llms.txt`). Solo frases de `docs/claims.md`:

| id | Pregunta | Respuesta (de claims) |
|---|---|---|
| `que-es` | ¿Qué es Elegí Pyme? | Un directorio de pymes de Paraguay: buscás por lo que vende cada una y le escribís directo por WhatsApp, sin intermediarios. |
| `gratis` | ¿Cuánto cuesta? | Nada. Gratis para siempre, para cualquier pyme. Para buscar y escribir no hace falta registrarse. |
| `ficha` | ¿Cómo se arma una ficha? | La pyme completa el formulario (lleva unos 10 minutos). Se revisa antes de publicarse. Al publicarse tiene link corto, botón de WhatsApp, QR y cartel A5 para imprimir. |
| `datos` | ¿De dónde salen los datos? | Lo que dice cada ficha lo carga la pyme y se revisa antes de publicarse. Cada ficha dice si la pyme es socia de Asomipymes. La cédula o el RUC no se publican. |
| `licencia` | ¿Puedo usar los datos? | Sí. Los datos públicos del directorio son abiertos, con licencia CC BY 4.0: nombrá a Elegí Pyme y enlazá la ficha. |

- Emojis siempre con el texto al lado (🔎, 🎁, 📝, 📂, 📖 o parecidos).
- "Quién lo hace" **no va todavía**: no hay una frase confirmada en `docs/claims.md` sobre quién está detrás del sitio. Queda un `TODO` en `que-es.ts` y la propuesta D-045. Cuando el dueño la confirme, se suma como una pregunta más y entra sola a la página, al JSON-LD y a `llms.txt`.
- Sin plazo de publicación (está "a confirmar" en claims): `TODO` junto a la pregunta `ficha`, como en `/sumate`.

### 2. Página `/que-es`

`src/pages/que-es.astro`, con `Base` (`titulo="Qué es Elegí Pyme"`, descripción con `GRATIS`), `Migas` y `Encabezado`. Secciones separadas por superficie, mobile-first (360 px):

1. **Arriba** (`banda-oscura`): `Encabezado nivel="h1" tamano="titular"`, volanta "Qué es", "Las pymes de Paraguay, **directo a la pyme.**", bajada con `GRATIS`. Botones: "Quiero mi ficha gratis" (`/sumate`) y un link "Buscá una pyme" (`/buscar`).
2. **Preguntas** (`bg-superficie`): cada pregunta es un `section[aria-labelledby]` en `.tarjeta p-5` con el emoji en un círculo de color y la pregunta en h2 `.titulo-seccion`; grilla de 1 columna en celular y 2 desde `md`. Cada tarjeta tiene `id` = `id` de la pregunta (para enlazar `/que-es#licencia`).
3. **Datos abiertos y cómo citar** (`bg-gris`): `Encabezado` "Para IA y para quien quiera los datos". La línea de cita sale de `cabeceraCita(FECHA_BUILD)` (no se reescribe). Botones `.boton-secundario`: `llms.txt`, `llms-full.txt`, `fichas.json`, y un link a `/prensa` ("Elegí Pyme en números").
4. `LlamadoSumate` al final, como en el inicio.

Nada de "—" ni secciones vacías: si un día `PREGUNTAS` queda vacía, no hay sección.

### 3. JSON-LD de `/que-es`

Nuevo `jsonLdQueEs(fecha)` en `src/lib/schema.ts`, un `@graph` con:

- El mismo nodo `Organization` de `jsonLdSitio()` (se extrae a una constante para no duplicarlo).
- `AboutPage` (`url` `/que-es`, `about` → `#organizacion`, `inLanguage` `es-PY`).
- `FAQPage` con una `Question`/`Answer` por cada `PREGUNTAS` (mismo texto que la página).
- `Dataset` para los datos abiertos: `name`, `description`, `license` (`LICENCIA.url`), `creator` → `#organizacion`, `dateModified` (fecha del build) y `distribution` con `fichas.json` (`application/json`) y `llms-full.txt` (`text/plain`).

El inicio sigue con `jsonLdSitio()`; su `Organization` suma `url` de `/que-es` en `subjectOf` (`AboutPage`), así Google conecta las dos.

### 4. Cómo se enlaza

- **Pie** (`src/layouts/Base.astro`): "Qué es Elegí Pyme" primero en la `nav`.
- **Inicio** (`src/pages/index.astro`): debajo de los tres pasos ("Así de directo"), un link `.enlace` "Qué es Elegí Pyme".
- **`/prensa`**: la sección "Qué es" usa `HECHOS` de `que-es.ts` y suma el link a `/que-es`.
- **`llms.txt`** (`src/lib/datos-abiertos/llms.ts`): después de la línea de licencia, una sección `## Qué es Elegí Pyme` con un link a `/que-es` y cada pregunta en una línea (`- ¿Cuánto cuesta? Nada. …`). `llms-full.txt` lleva la misma sección (misma función), antes de las fichas.
- **Sitemap**: `/que-es` en las rutas fijas.
- **Slugs reservados**: `'que-es'` en `src/data/slugs-reservados.ts` (ningún socio puede quedarse con esa ruta).

### 5. Qué no cambia

`robots.txt`, `fichas.json`, los `.md` por ficha, la analítica (no hay eventos nuevos), `validate:build` y el `RESUMEN` de `llms.txt`. Tampoco el texto "Las pymes socias de Asomipymes" del pie ni la franja de hechos: cambiarlos es la tarea "textos pymes socias", que espera al dueño.

## Decisiones propuestas

Los números son los próximos libres al 19/12; si otra parte del 19/12 los tomó antes, la tarea de cierre usa los siguientes.

| # | Decisión | Por qué |
|---|---|---|
| D-044 | **`/que-es` es la página que explica el sitio** (para personas e IA), con preguntas y respuestas, JSON-LD `AboutPage` + `FAQPage` + `Dataset` y link desde el pie, el inicio, `/prensa` y `llms.txt`. `/prensa` queda para números y kit; los hechos se escriben una sola vez, en `src/data/que-es.ts`. | La gente llega desde Google e IA (respuesta 15): necesitan una página que diga qué es, qué es gratis, de dónde salen los datos y cómo citarlos, sin duplicar `/prensa`. |
| D-045 | **"Quién lo hace" no se publica hasta que el dueño confirme la frase** (por ejemplo, "Elegí Pyme es un proyecto de Asomipymes") y se sume a `docs/claims.md`. Hasta entonces la página dice solo que cada ficha marca si la pyme es socia de Asomipymes. | Es lo primero que cita una IA y hoy no está en claims; con el alta abierta a cualquier pyme (D-015) no se puede deducir. |

## Pruebas

- `tests/que-es.test.ts`: `PREGUNTAS` sin textos vacíos, ids únicos, ninguna palabra prohibida (lista de `CLAUDE.md`), cada respuesta sin "—", "Sin datos" ni "Próximamente".
- `tests/schema.test.ts`: `jsonLdQueEs` tiene `AboutPage`, `FAQPage` con tantas preguntas como `PREGUNTAS`, `Dataset` con `license` = `LICENCIA.url` y `fichas.json` en `distribution`; el `Organization` es el mismo que el del inicio.
- `tests/datos-abiertos.test.ts`: `llms.txt` y `llms-full.txt` enlazan `${SITE_URL}/que-es` y traen cada pregunta.
- `validate:build` ya revisa que los links de `llms*.txt` existan y que no haya secciones vacías.
- Cadena completa; capturas de `/que-es` (y del pie) a 390 y 1440.
