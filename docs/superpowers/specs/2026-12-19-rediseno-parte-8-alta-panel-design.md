# Rediseño parte 8 · Alta y panel con el estilo nuevo

Fecha: 2026-12-19. Estado: aprobada por mí, según el pedido del dueño del 19/12 ("hacé todo de manera autónoma").

## Problema

La parte 1 cambió tokens y componentes, así que `/sumate`, `/sumate/cargar` y `/admin` ya tienen los colores nuevos. Pero su marcado quedó del rediseño anterior: opciones con casilla que no muestran cuál está marcada más allá del tilde chico, el rubro elegido no se distingue de los demás (el botón cambia `aria-pressed` y nada más), zonas de archivo y vistas previas con borde fino gris, pasos sin avance visible, un formulario largo sobre fondo plano y el final ("Recibimos tu ficha") sin ninguna alegría. El panel es una lista de tarjetas y un título suelto.

## Qué no cambia

Datos que se piden, pasos, textos, validaciones, borrador, Functions (`functions/`), privacidad y las pruebas e2e. Concretamente:

- Los campos privados (paso 6) los sigue dibujando `src/islands/formulario/privados.ts`; ninguno va al HTML (`validate:build` lo frena). El panel sigue siendo una cáscara sin datos en el HTML.
- Se mantienen todos los `id`, `data-*`, `name`, `for`, `aria-*`, `tabindex="-1"` de los títulos de paso, y los textos y nombres accesibles que usan `e2e/alta.e2e.ts`, `e2e/panel.e2e.ts`, `tests/panel-vista.test.ts` y `validate:build` (bloque "formulario").
- La clase `error` de los mensajes de campo se queda (la isla la usa).
- **El campo factura del paso 5 (`fieldset` con `data-factura`, `error-factura`) queda afuera:** lo toca la parte 5 ("factura por defecto") en paralelo. Esta parte no lo edita; la parte 5, al rehacerlo, usa la clase `.opcion` nueva (ver 1).
- La página sigue andando a 360 px sin scroll horizontal (lo controla el e2e).

## Diseño

### 1. Piezas nuevas en `src/styles/global.css` (capa `components`)

- `.opcion`: la tarjeta de casilla o radio. Radio `lg`, `--shadow-tarjeta`, `min-height` de control, `gap` 12 px, peso 600. Cuando tiene la entrada marcada (`.opcion:has(input:checked)`): fondo `accion-claro`, anillo de 2 px en `accion`. Las entradas adentro usan `accent-color: var(--color-accion)` y 20 px. Foco visible con el anillo de 3 px de `.campo`.
- `.zona-archivo`: zona para elegir logo o fotos. Radio `xl`, borde punteado de 2 px en `accion` al 40 %, fondo `accion-claro` al 50 %, foco visible (lo que hoy hace la constante `zona` de `cargar.astro`).
- `.marco-vista`: marco de "Así se ve tu ficha" (aside, diálogo, revisión y panel). Fondo `papel`, radio `xl`, `--shadow-tarjeta`, padding 16 px.
- `.barra-avance`: barra de 8 px, radio `full`, fondo `gris`; el `span` de adentro, en `accion` con degradé a `rosa`, toma el ancho de `--avance` (0 a 1) con transición (solo con `prefers-reduced-motion: no-preference`).
- `.tile-rubro[aria-pressed="true"]`: anillo de 4 px en `sol` con separación de 2 px y un poco de escala (respetando movimiento reducido).

### 2. `/sumate/cargar`

- Fondo de la página `gris`; cada paso (`section[data-paso]`) es una `.tarjeta` con `p-5 sm:p-8`. El aviso de borrador (`data-reanudar`) queda como está.
- Portada (paso 0): el `h1` pasa a `Encabezado` (`nivel="h1"`, `tamano="h1"`, `titulo="Cargá tu pyme."`, `fuerte="Es gratis."`, `filete`, `bajada` con el texto actual). Encabezado gana un prop `enfocable` que pone `tabindex="-1"` en el título (la isla lo enfoca). "Tené a mano" queda con su texto, cada fila con un emoji al lado del texto (🖼️ logo, 💬 WhatsApp, 🪪 cédula, 📷 fotos, 🕘 horarios), `aria-hidden` en el emoji. "Te lleva unos 10 minutos" pasa a `.volanta`.
- Avance: debajo de "Paso N de 6" va una `.barra-avance`; la isla (`src/islands/formulario/index.ts`, donde hoy escribe `data-progreso-texto`) pone `--avance = n / 6`. La barra es decorativa (`aria-hidden`); el texto sigue siendo el que se lee.
- Rubro (paso 1): los botones de rubro suman la clase `tile-rubro`, radio `lg` (antes `md`) y `--shadow-tarjeta`. Cuando están elegidos se ve el anillo `sol`.
- Opciones con casilla o radio (vende a, atención, cobertura, envío, pagos, días del horario): de `tarjeta flex min-h-11 items-center gap-3 px-3 py-2 font-semibold` a `opcion px-3 py-2`. Igual en `privados.ts` (`OPCION`). **Factura no.**
- Zonas de logo y fotos: `.zona-archivo` (reemplaza la constante `zona`), con un emoji 📷 al lado del texto.
- Etiquetas cargadas (productos, lo que buscás, ciudades): píldora (`rounded-full`, fondo `accion-claro`, texto `accion`) en vez de rectángulo con borde; el botón de quitar sigue de 44 px. La clase está repetida en `controles.ts` e `index.ts`: se arma una sola constante en `controles.ts` y `index.ts` la importa.
- Fotos cargadas (`fotos.ts`): miniatura con radio `md`.
- Vistas previas (aside, `data-vista-revision`, diálogo): `.marco-vista`. El diálogo, radio `xl` y `--shadow-flotante`.
- Final (`data-paso="fin"`): "Recibimos tu ficha" en `Encabezado` (`titulo="Recibimos"`, `fuerte="tu ficha"`, `enfocable`, mismo `id`; el texto se lee igual), un 🎉 con texto al lado en el aviso, el link de la ficha en `.marco-vista` con fuente display, y "Qué pasa ahora" como tres pasos con círculo numerado (`.numero-paso`), sin cambiar los textos.

### 3. `/sumate`

Ya tiene banda oscura y `Encabezado`. Se suma: un emoji grande con texto al lado en cada tarjeta de "Lo que te llevás" (🔗 link, 💬 WhatsApp, 🖨️ cartel, 🔎 buscador) sobre un círculo `accion-claro`, y la sección "Cómo sumarte" sobre superficie `beige` (sol claro), para separar por superficie. Textos y `TODO` del plazo, iguales.

### 4. `/admin` (D-nueva A)

Es una herramienta: toma los componentes nuevos y nada de fiesta.

- Arriba, `Encabezado` con `nivel="h1"`, `titulo="Panel"` (mismo nombre accesible), fondo de página `gris`.
- Filas de la cola (`filaHtml` en `src/lib/alta/panel/vista-panel.ts`): tarjeta con `p-4`, nombre en fuente display, y las marcas (`Socia · Verificada · Pendiente de publicar · 2 alertas`) en una línea en `accion` cuando hay alertas. El texto unido no cambia (lo prueba `tests/panel-vista.test.ts`).
- Revisión: "Así queda la ficha" en `.marco-vista`; Chequeos, Datos de quien la cargó, Qué hacés e Historia en `.tarjeta p-5`; "Verificada" usa `.opcion`.
- Sin emojis, degradés ni movimiento de más en el panel.

## Decisión nueva para el dueño

| D | Decisión | Por qué |
|---|---|---|
| D-nueva A (tomar el próximo número libre al cerrar) | **El panel (`/admin`) usa los componentes nuevos (botones, campos, chips, tarjetas y titulares) pero sin emojis, degradés ni movimiento de más.** El alta sí lleva el tono alegre (emojis con texto, barra de avance de color, festejo al enviar). | El panel lo usa una sola persona para revisar rápido; el color de fiesta ahí distrae. El alta es la primera impresión de la pyme. |

## Pruebas

- Sin lógica nueva salvo la barra de avance (una línea en la isla) y el prop `enfocable` de `Encabezado`.
- `tests/panel-vista.test.ts` sigue igual y en verde.
- `pnpm test:e2e` (alta y panel a 360 px) en verde, sin tocar los tests.
- Cadena completa y `validate:build` (bloque formulario: pasos, `data-error`, `for`, `aria-describedby`, nada privado en el HTML).
- Capturas del pliegue de `/sumate`, `/sumate/cargar` (portada y paso 1 con un rubro elegido) y `/admin` (cáscara) a 390 y 1440.
