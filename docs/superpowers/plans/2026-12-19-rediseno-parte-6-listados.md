# Plan · Rediseño parte 6 · Listados

Spec: `docs/superpowers/specs/2026-12-19-rediseno-parte-6-listados-design.md`. Leé la spec y `CLAUDE.md` antes de cada tarea. Cada tarea la hace un agente nuevo, que commitea solo lo suyo en `dev` (voseo en el mensaje). Antes de commitear: `pnpm lint && pnpm check && pnpm test`. Sin `sleep` ni sondeo; salidas largas con `tail`/`grep`.

## Tareas

- [x] **T1 Helpers con test.**
  - `src/data/rubros.ts`: `cssRubros(): string`, una regla `.rubro-<slug>{--rubro:<color>;--rubro-claro:<claro>}` por cada `RUBROS`.
  - `src/lib/ciudades.ts`: `ciudadesDelRubro(ciudades: Ciudad[], rubroSlug: string)` → `{ slug, nombre, cantidad }[]` con la cantidad del rubro en esa ciudad (de `ciudad.rubros`), orden por cantidad desc y nombre (`localeCompare 'es'`).
  - `src/lib/busqueda/cruce.ts`: `Compradora` suma `rubro` (slug de `s.rubro`).
  - Tests: `tests/rubros-css.test.ts` nuevo (una regla por rubro, trae `color` y `claro`, slugs `/^[a-z0-9-]+$/`); casos nuevos en `tests/ciudades.test.ts` (filtra, cantidad del rubro, orden, vacío); en `tests/cruce.test.ts` actualizá el `toEqual` con `rubro` (solo agregás el campo, no aflojes la aserción).
  - Verificá: `pnpm test` en verde.

- [x] **T2 La tarjeta nueva.**
  - `src/layouts/Base.astro`: en el `<head>`, `<style is:inline set:html={cssRubros()} />`.
  - `src/styles/global.css`: `.tarjeta-socio` (variables por defecto `accion`/`accion-claro`, franja de 6 px con `linear-gradient` de fondo, sin `overflow: hidden`; hover/`focus-within` sube 2 px y pasa a `--shadow-flotante`, solo con `prefers-reduced-motion: no-preference` y `hover: hover`), `.punto-rubro` (10 px, `--rubro`, radio full) y `.marco-avatar` (64 px, `--rubro-claro`, radio md, centra el avatar).
  - `src/components/TarjetaSocio.astro`: clases `tarjeta tarjeta-socio rubro-<socio.rubro>`, avatar dentro de `.marco-avatar`, nombre con `font-display`, punto antes de `rubroYCiudad`. `gap`/padding como hoy.
  - `src/islands/tarjeta-html.ts`: `DatosTarjeta.rubro: string` (slug) y el mismo marcado. `src/islands/buscador.ts` pasa `d.rubroSlug`; `src/islands/socios-azar.ts` (`SocioAzar.u`) y `src/pages/index.astro` (agrega `u: s.rubro` a los datos del bloque al azar) pasan el slug.
  - Tests: `tests/tarjeta.test.ts` (la función `navegador` pasa `rubro: s.rubro`; nuevo caso: trae `rubro-<slug>` y `punto-rubro`; el de "mismo HTML" sigue igual) y los datos de `tests/analitica-termino.test.ts` suman `rubro`.
  - Verificá: `pnpm lint && pnpm check && pnpm test`; `pnpm build` y mirá en `dist/index.html` que esté el `<style>` con `.rubro-alimentos`.

- [x] **T3 Rubro y rubro en ciudad.**
  - `src/styles/global.css`: `.fila-pildoras` (copiá `.fila-rubros` de `src/pages/index.astro`, que se borra ahí; el inicio usa la clase nueva).
  - `src/pages/rubro/[rubro].astro`: fila "Por ciudad" (`h2` chico "Por ciudad", `ul.fila-pildoras`, `a.chip` con `Icono mapa`, nombre y cantidad, a `/ciudad/<ciudad>/<rubro>`) con `ciudadesDelRubro(ciudadesConSocios(socios sin muestra), rubro.slug)`, pasada por props desde `getStaticPaths`; sin ciudades, no se renderiza nada. Grilla `gap-4` en banda `bg-gris` (`seccion`), llamado de pedido abajo.
  - `src/pages/ciudad/[ciudad]/[rubro].astro`: cabecera igual a la de `/rubro/<rubro>` (`header.sobre-rubro` con color, dos `TramaRubro`, `Migas sobreColor`, `h1.h1` con ícono, cantidad, link "Todas las pymes de {rubro}" con `min-h-11` y subrayado). Grilla `gap-4` en banda `bg-gris`.
  - Verificá: cadena completa + `pnpm build && pnpm validate:build`; revisá a 360 px que la fila "Por ciudad" se deslice y no rompa el ancho.

- [x] **T4 Ciudad y ciudades.**
  - `src/components/PildoraRubro.astro`: prop opcional `href` (por defecto `/rubro/<slug>`).
  - `src/pages/ciudad/[ciudad]/index.astro`: cabecera en `bg-superficie` con `Encabezado` (volanta "📍 Ciudad"); debajo, `h2` chico "Elegí un rubro" y `ul.fila-pildoras` con `PildoraRubro` (`cantidad`, `href=/ciudad/<ciudad>/<rubro>`), solo si hay rubros; grilla `gap-4` en banda `bg-gris`; **sacá** la sección "Por rubro en" con `TileRubro` (D-046).
  - `src/pages/ciudad/[...indice].astro`: cada ciudad como `a.tarjeta` con círculo de 40 px `bg-accion-claro` y `Icono mapa` en `text-accion`, nombre `font-display font-extrabold text-lg` y "N pymes"; grilla `gap-4` sobre `bg-gris`.
  - Verificá: cadena completa + `pnpm build && pnpm validate:build` (las ciudades siguen con 3 tarjetas o más).

- [x] **T5 Compran y buscar.**
  - `src/pages/compran/[...indice].astro`: cada `li` pasa a `tarjeta tarjeta-socio rubro-<c.rubro> p-4` con `data-compradora`; nombre en `font-display`; "Busca" en rótulo y cada cosa en etiqueta `rounded-full px-3 py-1 text-sm font-semibold` con fondo `var(--rubro-claro)` (en `ul.flex.flex-wrap.gap-2`, sin viñetas); grilla `gap-4` en banda `bg-gris`.
  - `src/pages/buscar.astro`: `data-resultados` y `data-lista-relacionados` pasan a `gap-4`. Nada más.
  - Verificá: cadena completa + build y `validate:build`; con `pnpm preview`, buscá "joyas" y mirá que las tarjetas tengan la franja de color.

- [x] **T6 Verificación y cierre.**
  - Cadena: `pnpm lint && pnpm check && pnpm test && pnpm build && pnpm validate:build`.
  - Capturas del primer pliegue (no página entera) a 390 y 1440 en `ux-audit/capturas/despues-parte-6/`: `/rubro/alimentos`, una `/ciudad/<ciudad>`, un `/ciudad/<ciudad>/<rubro>`, `/ciudad`, `/compran` (si se construye) y `/buscar?q=joyas` (esperá a que aparezcan las tarjetas). Serví `dist/` con `python3 -m http.server 4399` y el Chromium de Playwright.
  - Copiá D-046 y D-047 de la spec a `docs/decisiones.md` (con el próximo número libre si ya los tomó otra parte; corregí la spec si cambian).
  - `ROADMAP.md` (parte 6 hecha), `REPORTE.md` (una fila por tarea) y el avance de este plan y de `docs/superpowers/plans/2026-12-19-pendientes-autonomo.md` (P6).

## Avance
- 19/12: T1 a T5, revisión y cierre hechos; cadena en verde (573 tests, 670 páginas). Capturas en `ux-audit/capturas/despues-parte-6/`.
