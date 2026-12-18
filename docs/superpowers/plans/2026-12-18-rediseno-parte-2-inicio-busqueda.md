# Plan: rediseño, parte 2 (inicio y búsqueda)

Spec: `docs/superpowers/specs/2026-12-18-rediseno-parte-2-inicio-busqueda-design.md`. Rama `dev`. Node: `export PATH=$HOME/.nvm/versions/node/v22.24.0/bin:$PATH`.
Cadena: `pnpm lint && pnpm check && pnpm test`; en T3 también `pnpm build && node scripts/validate-build.mjs`.

## Tareas

- [x] **T1 Píldora, buscador píldora y hero del inicio.** `src/components/PildoraRubro.astro` (nuevo), variante `grande` de `src/components/Buscador.astro`, y `src/pages/index.astro` (hero con degradé y manchas, titular "¿Qué estás / buscando?", fila de rubros, "Probá con", orden nuevo de bloques, pasos en tarjetas). Spec §1–§3.
- [x] **T2 `/buscar` vacío y sugerencias.** Bloque "Elegí un rubro" + "Probá con" en `src/pages/buscar.astro`, que la isla `src/islands/buscador.ts` oculta cuando hay búsqueda; estilo nuevo de la lista de sugerencias en `Buscador.astro`. Spec §4–§5.
- [x] **T3 Verificación.** Cadena completa + build; capturas del pliegue de `/` y `/buscar` a 390 y 1440 en `ux-audit/capturas/despues-parte-2/`; el buscador del inicio debe quedar arriba de los 300 px en 390×844.
- [x] **T4 Cierre.** ROADMAP, REPORTE.md (sección de la parte 2) y memoria.

## Avance

- 2026-12-18: T1 y T2 hechas en la sesión principal (el subagente de T1 se cayó por contexto). PildoraRubro, buscador píldora, hero nuevo y orden del inicio; /buscar con rubros y "Probá con" antes de escribir (la isla lo oculta al buscar); sugerencias con radio grande y sombra. Lint, check y 548 tests en verde. Falta: build, capturas y cierre.
- 2026-12-18: T3 y T4 hechas. Buscador en y=256 a 390×844; volanta corregida para que no se estire. Parte 2 cerrada.
