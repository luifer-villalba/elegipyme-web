# Plan · Rediseño parte 5 · Factura por defecto

Spec: `docs/superpowers/specs/2026-12-19-rediseno-parte-5-factura-design.md`.

Cada tarea la hace un agente nuevo. Leé la spec y `CLAUDE.md` antes. Archivos largos por partes (`grep -n`, `sed -n`). No hay migración: `fichas.datos` y `privados.datos` son JSON. Ninguna tarea toca Cloudflare ni datos reales.

## Tareas

- [x] **T1 Esquema y panel.**
  - `src/lib/ficha/campos-privados.json`: sumá `"motivoSinFactura"`.
  - `src/lib/ficha/esquema.ts`: en `privadoSchema`, `motivoSinFactura: z.string().trim().min(10, 'Contá un poco más: al menos 10 letras.').max(200, 'Como mucho 200 letras.').optional()`. En `faltantesDeSolicitud`, si `typeof f.factura !== 'boolean'`, `falta('factura', 'Contanos si das factura.')`. Función pura nueva y exportada `faltaMotivoSinFactura(ficha: Partial<Ficha>, privado: Record<string, unknown>)` → `{ campo: 'motivoSinFactura', mensaje: 'Contanos por qué no das factura.' }` o `undefined`.
  - `src/lib/alta/panel/vista-panel.ts`: en `filasPrivados`, fila `{ dt: 'Por qué no da factura', dd: texto(x.motivoSinFactura) }` después de "Razón social".
  - Tests: `tests/ficha-esquema.test.ts` (faltante de factura; las tres ramas de `faltaMotivoSinFactura`; mínimo y máximo del motivo) y `tests/panel-vista.test.ts` (la fila nueva sale con dato y no sale sin dato).
  - Verificá: `pnpm test -- ficha-esquema panel-vista validate-build-privados` y `pnpm check`.

- [x] **T2 Recibir en el servidor.** `src/lib/alta/recibir.ts`: después de los `safeParse` (cerca de la línea 206), si `faltaMotivoSinFactura(fichaOk.data, privadoOk.data)` devuelve error, sumalo a `errores` (misma forma que los de Zod). Si la ficha no tiene `factura === false`, borrá `motivoSinFactura` del privado antes de guardar y de `avisar`. `functions/api/solicitudes.ts` no cambia.
  - Tests en `tests/alta-recibir.test.ts`: No sin motivo → rechazo con campo `motivoSinFactura`; No con motivo → se guarda con motivo; Sí con motivo → se guarda sin motivo; sin `factura` → rechazo con campo `factura`.
  - Verificá: `pnpm test -- alta-recibir` y `pnpm check`.

- [x] **T3 Formulario.**
  - `src/lib/alta/formulario/borrador.ts`: `borradorNuevo()` con `ficha: { factura: true }`. `armarPrivado`: si `b.ficha.factura !== false`, borrá `motivoSinFactura`.
  - `src/lib/alta/formulario/pasos.ts`: `'motivoSinFactura'` en `CAMPOS_POR_PASO[6]` (después de `razonSocial` o donde quede junto al documento); en `erroresDelPaso`, agregá el error de `faltaMotivoSinFactura(ficha, armarPrivado(b))`.
  - `src/islands/formulario/contacto.ts`: en `pintar()`, si `f.factura === undefined`, `ctx.poner('factura', true)` y marcá "Sí".
  - `src/pages/sumate/cargar.astro` (fieldset `factura`, ~línea 581): legend "¿Das factura?" sin "(opcional)"; opciones "Sí, doy factura" y "No doy factura"; `<p id="ayuda-factura">` "Si no das factura, en el último paso te preguntamos por qué. Eso no se publica." y sumalo a `aria-describedby`. **No** pongas `motivoSinFactura` en el HTML (validate:build lo prohíbe).
  - `src/islands/formulario/privados.ts`: sumá `ficha: () => Partial<Ficha>` a `ContextoPrivado` (y pasalo desde `src/islands/formulario/index.ts`, ~línea 491). Dibujá el campo `motivoSinFactura` (textarea, etiqueta "¿Por qué no das factura?", ayuda "Ejemplo: recién empiezo y todavía no tengo timbrado.", su `data-error`) dentro del bloque "Esto no se publica"; visible solo si `ctx.ficha().factura === false` (en `pintar()` mostralo u ocultalo con `hidden`). Mismo patrón que los otros campos del archivo.
  - Tests en `tests/formulario-pasos.test.ts`: borrador nuevo con `factura: true`; paso 6 con No y sin motivo → error `motivoSinFactura`; con Sí no hay error y `armarPrivado` no trae el motivo.
  - Verificá: `pnpm test -- formulario-pasos`, `pnpm check`, `pnpm build && pnpm validate:build`. A mano en `pnpm dev`, a 360 px: el paso 5 arranca con "Sí"; con "No", el paso 6 pide el motivo y no deja seguir sin él.

- [x] **T4 Contador "casi todas dan factura".**
  - `src/lib/contador.ts`: `contarFactura(socios: Socio[]): { dan: number; total: number }` (sin muestra; `dan` = `s.ficha.factura === true`; `total` = todas las reales). `textoFactura(c)`: `undefined` si `total < 10` o `dan / total < 0.8`; "Todas dan factura: {total} de {total}" si son todas; si no, "Casi todas dan factura: {dan} de {total}". Constantes `MINIMO_FACTURA = 10` y `PORCENTAJE_FACTURA = 0.8` arriba del archivo.
  - `src/pages/index.astro` (la `dl data-contador`, ~línea 106) y `src/pages/prensa.astro` (~línea 50): un ítem más con `dt` "Factura" (`sr-only` en el inicio, como los otros) y el texto, dentro de `{texto && …}`.
  - `docs/claims.md`, tabla "Confirmados": fila "Cuántas pymes dan factura | Contador del inicio, `/prensa` | Se cuenta en el build; lo declara la pyme en el alta y lo revisa Asomipymes antes de publicar".
  - Tests en `tests/contador.test.ts`: ignora las de muestra; las sin dato cuentan en el total; `textoFactura` con 9 de 9 (no sale), 79 de 100 (no sale), 80 de 100 ("Casi todas…"), 12 de 12 ("Todas…").
  - Verificá: `pnpm test -- contador`, `pnpm check`. Con las fichas de ejemplo (sin dato) el texto no sale: confirmalo con `grep -c "dan factura" dist/index.html` → 0 después de `pnpm build`.

- [x] **T5 Verificación y cierre.**
  - Cadena: `pnpm lint && pnpm check && pnpm test && pnpm build && pnpm validate:build` (salidas con `tail`).
  - Capturas a 390 y 1440 en `ux-audit/capturas/despues-parte-5/`: paso 5 del alta con "Sí" marcado y paso 6 con "No" (campo del motivo visible).
  - `docs/decisiones.md`: copiá la decisión de la spec como D-049 con fecha 2026-12-19 (D-046 a D-048 ya estaban tomadas; la spec quedó corregida).
  - `ROADMAP.md`: marcá la parte 5 del rediseño como hecha. `REPORTE.md` (raíz): qué cambió y qué queda (las fichas viejas sin el dato; el texto del contador sale recién con 10 pymes y 80 %).
  - Commit en `dev` con mensaje en voseo.

## Avance

- 2026-12-19: spec y plan escritos.
- 2026-12-19: T1 a T4, arreglos de la revisión y T5 hechos. La decisión quedó como D-049.
