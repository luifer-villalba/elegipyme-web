# Plan: rediseño, parte 1 (base visual nueva)

Spec: `docs/superpowers/specs/2026-12-18-rediseno-parte-1-base-design.md`. Valores y contrastes: `docs/direccion-visual.md`.
Rama: `dev`. Lo sube a main el merge programado (cada 2 h, solo si la cadena pasa); el agente no hace push por su cuenta. El modo nocturno empezó el 18/12/2026.

Cadena antes de cada commit (cuando ya no exista `lint:tokens`, sin ese paso):
`pnpm lint && pnpm check && pnpm test` y, en la tarea 5, `pnpm build && pnpm validate:build`.

## Tareas

- [x] **T1 Tokens y fuentes.**
  - Archivos: `src/styles/tokens.css`, el inicio de `src/styles/global.css` (imports) y `package.json`.
  - Cambia los valores según la tabla de la spec §1 y suma los tokens nuevos, los radios (con `xl`) y las sombras. Se dejan de anular las sombras con `initial` y se declaran las tres.
  - Agrega `--font-display` y `--ease-rebote`/`--dur-corta`, y sube el titular.
  - `pnpm add @fontsource-variable/bricolage-grotesque@5.3.2`, la importa en global.css y saca el import de Manrope 300.
- [x] **T2 Componentes.** `src/styles/global.css` según la spec §2: botones, secundario, campo, tarjeta, chip, titulares, titulo-seccion, filete, volanta y numero-paso. El movimiento va solo con `prefers-reduced-motion: no-preference`. Busca con grep usos de `font-light` o `font-weight: 300` en `src/` que dependan del estilo "dos pesos" y los ajusta.
- [x] **T3 Rubros y colores fuera del CSS.**
  - `src/data/rubros.ts`: los 18 colores vivos, el campo `claro` (interfaz y cada entrada) y el comentario de cabecera nuevo.
  - `src/styles/colores.ts`: `COLOR_TEXTO #16132B` y `COLOR_PAPEL #F6F5FB`.
  - Corre los tests que tocan rubros y portadas.
- [x] **T4 Reglas y documentos.**
  - Borra `scripts/check-tokens.mjs` y `scripts/check-contrast.mjs`, el script `lint:tokens` y el paso del CI.
  - Saca `lint:tokens` de README.md y ROADMAP.md.
  - Actualiza CLAUDE.md y README §rubros (spec §5).
  - Agrega el aviso en REBRAND.md y la decisión D-043 en `docs/decisiones.md`, marcando la parte visual reemplazada en las decisiones que correspondan.
  - Busca con grep otras menciones a "sobrio", "apagado" o "terracota" en docs vivos (no en planes ni specs viejos).
- [x] **T5 Verificación.**
  - Cadena completa y build.
  - Capturas del primer pliegue a 390 y 1440 px de inicio, buscar?q=joyas, una ficha de muestra, rubro/alimentos y sumate, en `ux-audit/capturas/despues-parte-1/`.
  - Revisar a ojo y arreglar lo que se vea roto (texto ilegible, desbordes).
  - Generar una portada y mirarla.
- [x] **T6 Cierre.** ROADMAP (nota de la parte 1), REPORTE.md y memoria.

## Avance
(se completa al cerrar cada tarea: commit y nota corta)
- T1 1188501 · T3 cb2abe1 · T2 3086641 · T4 (este commit). Node: usar ~/.nvm/versions/node/v22.24.0 (Astro rechaza 22.23.3).
- T5 verificación en verde (669 páginas, 548 tests), capturas en ux-audit/capturas/despues-parte-1/. T6 cierre: ROADMAP y REPORTE.md. Parte 1 completa.
