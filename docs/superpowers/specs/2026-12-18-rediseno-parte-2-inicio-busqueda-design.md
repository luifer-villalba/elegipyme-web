# Rediseño, parte 2: inicio y búsqueda, "buscá de una"

Fecha: 18/12/2026. Depende de la parte 1 (base visual, D-043). Aprobación: el dueño dijo "arrancá y hacé de manera autónoma" (18/12/2026), así que esta spec se da por aprobada y se revisa con él al final.

## Objetivo

Que la persona entre y en el primer vistazo, también en el celular, tenga el buscador a mano y una forma de elegir sin escribir. El pedido del dueño: "que la gente entre y de una pueda buscar/encontrar".

Hoy, en el celular de 390 px, el buscador del inicio arranca recién a unos 450 px de la parte de arriba, debajo de un titular de cuatro líneas. Los rubros aparecen tres pantallas más abajo.

## Alcance

Incluye:

1. El primer bloque del inicio (hero).
2. El orden de los bloques del inicio.
3. El buscador grande (`Buscador.astro`, variante `grande`) y la lista de sugerencias.
4. La página `/buscar` cuando todavía no se escribió nada.
5. Una píldora de rubro nueva, `PildoraRubro.astro`.

No incluye: las tarjetas de resultados, que van en la parte 6 (listados); la ficha, que es la parte 3; y "Qué es Elegí Pyme", que es la parte 4.

## Diseño

### 1. Hero del inicio

- **Fondo:** degradé de `texto` a un violeta oscuro (`color-mix` de `accion` con `texto`), con 3 manchas decorativas de color (`sol`, `coral`, `menta`) en CSS, borrosas, `aria-hidden`, sin imágenes. Sigue siendo `.banda-oscura`, para que los textos tomen sus colores.
- **Orden:**
  1. La volanta de siempre (el contador de pymes).
  2. El titular corto en 2 líneas: `titulo="¿Qué estás"` y `fuerte="buscando?"`.
  3. El buscador.
  4. Una bajada de una línea: "Pymes de Paraguay. Les escribís directo por WhatsApp, sin intermediarios."
- **Sin filete en el hero:** el titular ya lleva el subrayado.
- **El buscador grande pasa a ser una píldora:** caja blanca de radio full con `shadow-flotante`, el campo sin borde adentro y el botón "Buscar" redondo adentro a la derecha. Alto de 3.5 rem. En el celular, el botón muestra solo la lupa y el texto queda para lectores de pantalla (`solo-lectores`).
- **Abajo del buscador, la fila "O elegí un rubro":** píldoras de los rubros que tienen socios, ordenadas por cantidad. En el celular es una sola fila con scroll horizontal (scroll-snap, sin barra visible, con un borde que se desvanece a la derecha). En escritorio se acomodan en varias líneas.
- **Debajo, "Probá con":** las búsquedas de `LO_MAS_BUSCADO` como chips chicos translúcidos, igual que hoy pero más chicos.
- **Resultado en 390×844:** el campo de búsqueda empieza antes de los 300 px de arriba y la fila de rubros entra en el primer pliegue.
- **Contador y `FranjaHechos`:** quedan en la franja de abajo del hero, igual que hoy.

### 2. `PildoraRubro.astro` (nuevo)

- Link a `/rubro/{slug}` con `min-h-11`, radio full y fondo `rubro.claro`, texto `texto`, peso 800.
- Adentro lleva un círculo de 28 px en `rubro.color` con el ícono del rubro en blanco, el `corto` del rubro y, opcional, la cantidad (en el celular solo el número, en un globito).
- Hover: sube 1 px. Respeta `prefers-reduced-motion`.
- Se usa en el hero y en `/buscar` vacío.

### 3. Orden de los bloques del inicio

1. Hero.
2. "Pymes que capaz no conocías" (al azar), que sube, para que lo primero debajo del buscador sean pymes reales.
3. Los tres pasos, con tarjetas blancas (`.tarjeta`) y el número grande en un círculo `accion-claro`.
4. Los rubros en grilla (`TileRubro`), como hoy.
5. Los llamados (pedido y sumate).

### 4. Sugerencias mientras escribís

Lista con radio lg, `shadow-flotante`, sin borde y con aire. Antes del nombre de cada sugerencia de rubro va un punto de 10 px con el color del rubro, si el dato está. Solo cambia el estilo: la lógica de `sugerencias.ts` queda igual, salvo para agregar el punto si la sugerencia tiene rubro. Si no lo tiene, no se agrega.

### 5. `/buscar` sin búsqueda

Mientras no haya `q` (el primer render, o el campo vacío), debajo del buscador se muestran:
- "Elegí un rubro": las píldoras de todos los rubros con socios, en varias líneas.
- "Probá con": `LO_MAS_BUSCADO`.

Ese bloque está en el HTML y la isla lo oculta (`hidden`) cuando hay resultados o búsqueda. Sin JavaScript se ve siempre, y eso está bien. El buscador de `/buscar` también usa la variante píldora (`grande`).

## Qué no cambia

- El buscador, los sinónimos y el corrector.
- La analítica.
- El HTML sin JS: el formulario manda a `/buscar?q=`.
- El combobox ARIA.
- Los 4 socios del HTML del bloque al azar.
- `validate:build`: que no haya secciones vacías ni relleno. Si una ciudad o un rubro no tiene socios, no aparece.

## Pruebas

- `pnpm test`: los tests de búsqueda siguen igual. Un test nuevo de un helper puro `rubrosPorCantidad(socios)` (orden por cantidad desc, luego nombre; excluye los que tienen 0) si se crea en `src/lib/`.
- Build y `validate:build` en verde.
- Capturas del primer pliegue a 390 y 1440 px de `/` y `/buscar`, para comprobar que el buscador queda arriba de los 300 px en el celular.
