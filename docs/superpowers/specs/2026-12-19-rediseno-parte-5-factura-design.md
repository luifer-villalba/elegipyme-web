# Rediseño parte 5 · Factura por defecto

Fecha: 2026-12-19. Estado: aprobada por mí, según el pedido del dueño del 19/12 ("hacé todo de manera autónoma").

## Problema

El dueño pidió (ux-audit/ESTADO.md, 18/12): "Factura: por defecto (sí marcado en el alta; si no factura, lo tiene que justificar). El sitio dice 'casi todas facturan' con el número real."

Hoy `factura` es `z.boolean().optional()` en `src/lib/ficha/esquema.ts`. En el paso 5 del alta (`src/pages/sumate/cargar.astro`) la pregunta es "¿Das factura? (opcional)", sin nada marcado. Si la pyme dice "No", no se le pregunta nada más. El sitio no cuenta cuántas pymes dan factura.

## Diseño

### 1. En el alta, "Sí" viene marcado

- `borradorNuevo()` (`src/lib/alta/formulario/borrador.ts`) arranca con `ficha.factura = true`. Un borrador guardado de antes, sin el dato, también se pinta con "Sí" (`contacto.ts`, en `pintar()`: si `f.factura === undefined`, pone `true` y guarda).
- `cargar.astro`: la pregunta pasa a "¿Das factura?" (sin "opcional"). Opciones: "Sí, doy factura" y "No doy factura". Ayuda corta: "Si no das factura, en el último paso te preguntamos por qué. Eso no se publica."
- `faltantesDeSolicitud` pide `factura` (booleano): "Contanos si das factura." Con el "Sí" por defecto casi nunca salta, pero frena un envío armado a mano.

### 2. Si no factura, lo justifica, y la justificación es privada

- Campo nuevo **`motivoSinFactura`** en `privadoSchema`: texto de 10 a 200 letras, opcional en el esquema. Se suma a `src/lib/ficha/campos-privados.json`, así `validate:build` frena si aparece en `dist/`.
- Por qué privado: es para que Asomipymes revise el alta, no para quien compra. Puede contar cosas del régimen fiscal de la pyme que no tienen por qué ser públicas, y en la ficha no aporta (la ficha ya muestra la factura solo cuando la emite).
- Vive en la tabla `privados` (columna `datos`, JSON). **No hace falta migración**: `fichas.datos` y `privados.datos` son JSON libres.
- Regla cruzada, una sola función pura en `esquema.ts`: `faltaMotivoSinFactura(ficha, privado)` devuelve el error `{ campo: 'motivoSinFactura', mensaje: 'Contanos por qué no das factura.' }` cuando `ficha.factura === false` y no hay motivo. La usan el formulario (`pasos.ts`) y el servidor (`src/lib/alta/recibir.ts`).
- Si `factura` no es `false`, el motivo se descarta: `armarPrivado` no lo manda y `recibir.ts` lo borra antes de guardar (no guardamos de más).
- En el formulario, el campo se pide en el **paso 6**, dentro del bloque "Esto no se publica" que dibuja `src/islands/formulario/privados.ts`, y aparece solo si la pyme eligió "No". Va ahí porque las claves privadas no pueden estar en el HTML de `/sumate/cargar` (lo controla `validate:build`) y ese bloque ya es el de los datos que no se publican. Etiqueta: "¿Por qué no das factura?"; ayuda: "Ejemplo: recién empiezo y todavía no tengo timbrado."
- Panel: `filasPrivados` (`src/lib/alta/panel/vista-panel.ts`) suma la fila "Por qué no da factura".
- `functions/api/solicitudes.ts` no cambia: delega en `recibir.ts`.

### 3. La ficha, los filtros y los datos abiertos no cambian

- `PymeAPyme.astro` y la vista previa siguen mostrando "Emite factura legal" solo con `factura === true`. Con `false` o sin dato no hay fila (nada de "No factura", nada de relleno).
- El chip "Emite factura" de `/buscar` (EP-062, D-036) sigue igual: cuenta solo las que tienen `factura === true`.
- `/datos/fichas.json` sigue mostrando "Da factura: Sí/No" solo si hay dato.
- **Fichas existentes sin el dato**: no se tocan ni se les inventa un "Sí". No se muestran como que facturan, no entran al chip y en el conteo cuentan como que no (ver abajo). Cuando el dueño o la pyme editen la ficha, el dato se completa.

### 4. "Casi todas dan factura", con el número real

- Nuevo en `src/lib/contador.ts`: `contarFactura(socios)` → `{ dan, total }`, sin las fichas de muestra. `dan` son las que tienen `factura === true`; `total` son **todas** las reales, con dato o sin dato. Así el número nunca se infla: una ficha sin dato cuenta en contra.
- `textoFactura({ dan, total })` devuelve el texto o `undefined`:
  - Sale solo si `total >= 10` y `dan / total >= 0,8`. Con menos de 10 pymes el porcentaje no dice nada; por debajo del 80 % "casi todas" sería mentira.
  - 100 %: "Todas dan factura: {total} de {total}". Si no: "Casi todas dan factura: {dan} de {total}".
  - Si no cumple, no sale nada (ni otra frase en su lugar).
- Dónde se ve: en el contador del inicio (`src/pages/index.astro`, la `dl data-contador`, como un ítem más) y en el de `/prensa`. Mismo estilo que los otros ítems.
- Hoy las 200 fichas de ejemplo no tienen el dato, así que el texto no sale en el build sin D1. Es lo correcto.
- `docs/claims.md` suma la fila: "Cuántas pymes dan factura | Contador del inicio, `/prensa` | Se cuenta en el build; lo declara la pyme en el alta y lo revisa Asomipymes antes de publicar".

### Decisión nueva para el dueño

**D-049** (D-046 a D-048 ya las usaron las partes 6 y 8): **Factura por defecto.** En el alta "Sí, doy factura" viene marcado; quien elige "No" tiene que contar por qué, y ese motivo es privado (tabla `privados`, solo lo ve el panel). Las fichas viejas sin el dato no se tocan: no se muestran como que facturan. El inicio y `/prensa` dicen "Casi todas dan factura: N de M" solo si hay al menos 10 pymes y al menos el 80 % de **todas** (con o sin dato) factura; si no, no se dice nada. *Por qué:* lo pidió el dueño el 18/12; el motivo puede tocar la situación fiscal de la pyme, y un número que cuenta las fichas sin dato en contra no se puede inflar.

### Qué no cambia

Diseño de la ficha, filtros, buscador, índice, analítica, JSON-LD, slugs y migraciones.

## Pruebas

- `tests/ficha-esquema.test.ts`: `faltantesDeSolicitud` pide factura; `faltaMotivoSinFactura` con Sí, No con motivo, No sin motivo; `privadoSchema` acepta y limita `motivoSinFactura`.
- `tests/alta-recibir.test.ts`: No sin motivo se rechaza con el campo `motivoSinFactura`; Sí con motivo se guarda sin el motivo.
- `tests/formulario-pasos.test.ts`: borrador nuevo con `factura: true`; el paso 6 marca el error si eligió No y no escribió el motivo; `armarPrivado` descarta el motivo con Sí.
- `tests/contador.test.ts`: `contarFactura` ignora las de muestra y cuenta las sin dato en el total; `textoFactura` en 9 pymes, 79 %, 80 %, 100 %.
- `tests/panel-vista.test.ts`: la fila "Por qué no da factura".
- Cadena completa y capturas del paso 5 y del paso 6 con "No" a 390 y 1440.
