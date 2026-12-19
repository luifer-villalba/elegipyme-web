# Modo oscuro a elección: plan

Aprobado por el dueño el 19/12/2026 en el chat: "No me gusta el modo oscuro. Ponele modo claro default y que la gente con un toggle elija si quiere oscuro". El botón va en el pie, y una vez que pasa las pruebas se publica en `main`.

## Qué cambia

- El sitio arranca **siempre en claro**, aunque el sistema esté en oscuro.
- El oscuro se prende con un botón en el pie: "🌙 Usar modo oscuro". Prendido, dice "☀️ Usar modo claro" (revisión: el texto dice la acción, sin `aria-pressed`).
- Los colores oscuros no cambian (D-051): solo cambia **cuándo** se aplican.

## Tareas

### [x] T1. El oscuro pasa a depender de un atributo

- En `tokens.css` y `global.css`, cada `@media (prefers-color-scheme: dark)` pasa a `:root[data-tema="oscuro"]`, o a `[data-tema="oscuro"] …` si va adentro de una regla. Si una media query combina el oscuro con otras condiciones (reduced-motion, hover), queda la media query de las otras condiciones y el selector del atributo adentro.
- Actualizá los comentarios: `tokens.css:7` y `colores.ts:10`.
- En `Base.astro`:
  - `<meta name="color-scheme" content="light">`.
  - Un solo `theme-color`, con `COLOR_PAPEL`.
  - En el `<head>`, antes del CSS, un script inline chiquito: si `localStorage.getItem('tema') === 'oscuro'`, pone `data-tema="oscuro"` en `<html>`, cambia `color-scheme` a `dark` y `theme-color` a `COLOR_PAPEL_OSCURO`. Va dentro de un `try` por si `localStorage` falla.
- Nada de esto puede tocar el modo claro.

### [x] T2. El botón en el pie

- Una isla chica, `src/islands/tema.ts`, y un `<button>` en el pie de `Base.astro` (el pie es `banda-oscura`).
- El botón:
  - Arranca con `hidden`, y la isla lo muestra.
  - No usa `aria-pressed` (el texto ya dice la acción) y mide al menos 44 px (`.boton` o `min-h-11`).
  - Dice "🌙 Usar modo oscuro" o "☀️ Usar modo claro". El emoji va con `aria-hidden`.
- Al tocarlo, cambia `data-tema`, `color-scheme` y `theme-color`, y guarda `localStorage.tema` como `'oscuro'` o `'claro'`.
- La elección no va a la analítica.
- Tiene que verse bien sobre la banda en los dos modos y pasar el detector de contraste.

### [x] T3. Pruebas

- **`e2e/apoyo/contraste.ts` y `e2e/oscuro.e2e.ts`:** el modo oscuro se prende con `localStorage.tema = 'oscuro'` (por `addInitScript`), no con `emulateMedia`/`colorScheme`. Las mismas pantallas tienen que dar 0 problemas.
- **Pruebas nuevas en e2e:**
  - Con `colorScheme: 'dark'` y sin elección, `<html>` no tiene `data-tema` y el papel es claro.
  - Tocar el botón prende el oscuro, la elección sigue al navegar a otra página, y volver a tocarlo vuelve a claro.
  - Sin JavaScript no se ve el botón.
- **`tests/contraste.test.ts`:** si lee el bloque `@media` de `tokens.css`, que pase a leer el bloque del atributo.

### [x] T4. Cierre

- En `docs/decisiones.md`, agregá D-052: "El modo oscuro es a elección (botón en el pie); el sitio arranca en claro". Marcá en D-051 la parte del sistema como "Reemplazada por D-052".
- Poné al día ROADMAP, REPORTE y `docs/direccion-visual.md`, y la línea de CLAUDE.md, si habla del modo oscuro.
- Corré la cadena completa y el e2e.
