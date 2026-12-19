# Rediseño parte 6 · Listados

Fecha: 2026-12-19. Estado: aprobada por mí, según el pedido del dueño del 19/12 ("hacé todo de manera autónoma").

## Problema

Las páginas que muestran muchas pymes siguen con la cara de antes del rediseño: tarjetas blancas iguales entre sí, sin el color del rubro, en una grilla apretada sobre el mismo fondo de la página. `/rubro/<rubro>` ya tiene la cabecera de color, pero `/ciudad/<ciudad>` y rubro en ciudad son un titular suelto y una lista. `/compran` es una lista con viñetas. La parte 2 dejó para acá las tarjetas de resultados de `/buscar`, y la parte 3 ya le dio a la ficha el color del rubro (`--rubro` / `--rubro-claro`), `PildoraRubro`, `TileRubro` y `TramaRubro`, que acá se reusan.

## Alcance

Incluye `TarjetaSocio.astro` y su gemela del navegador (`src/islands/tarjeta-html.ts`), que se usan en el inicio ("Pymes que capaz no conocías"), en los resultados de `/buscar` y en "Otras pymes del rubro" de la ficha. También incluye `/rubro/<rubro>`, `/ciudad/<ciudad>`, `/ciudad/<ciudad>/<rubro>`, `/ciudad` y `/compran`.

No incluye: el buscador, los filtros ni la lógica de resultados; `/rubro` (índice de rubros, ya usa `TileRubro`); la ficha, salvo que hereda la tarjeta nueva; el modo oscuro (parte 9).

## Diseño

### 1. El color del rubro llega a la tarjeta con una clase

- Nuevo `cssRubros()` en `src/data/rubros.ts`: devuelve una regla por rubro, `.rubro-<slug>{--rubro:<color>;--rubro-claro:<claro>}`. `Base.astro` la emite una sola vez en el `<head>` (`<style is:inline set:html>`; son unas 15 líneas).
- Así la tarjeta del navegador solo necesita el slug del rubro, que el índice del buscador ya trae (`rubroSlug`). No se suman colores al índice ni se importa `rubros.ts` en las islas.
- `.tarjeta-socio` (en `global.css`) trae por defecto `--rubro: var(--color-accion)` y `--rubro-claro: var(--color-accion-claro)`, por si llega un slug sin regla.

### 2. La tarjeta nueva

Mismo contenido y mismo orden que hoy (nada nuevo que pueda quedar vacío):

- `article.tarjeta.tarjeta-socio.rubro-<slug>`, con `data-tarjeta-socio` (lo cuenta `validate:build`).
- **Franja de color arriba**: 6 px de `--rubro`, hecha con el fondo (`linear-gradient(var(--rubro) 0 6px, var(--color-superficie) 6px)`), sin `overflow: hidden`, para no cortar los anillos de foco.
- **Avatar** igual (56 px), sobre un cuadro `--rubro-claro` de 64 px con radio md, para que el logo blanco no se pierda.
- **Nombre** en Bricolage 800 (`font-display`), `text-lg`.
- **Rubro y ciudad**: antes del texto va un punto de 10 px en `--rubro` (`aria-hidden`), como en las sugerencias de la parte 2. El texto sigue siendo `rubroYCiudad`.
- Sello, WhatsApp y "Ver ficha" quedan igual.
- **Movimiento**: con `prefers-reduced-motion: no-preference` y `hover: hover`, la tarjeta sube 2 px y la sombra pasa a `--shadow-flotante` en `:hover` y `:focus-within`.
- `TarjetaSocio.astro` saca el slug de `socio.rubro`; `tarjetaHtml` recibe `rubro` (slug) en `DatosTarjeta`. `buscador.ts` le pasa `d.rubroSlug`; el inicio agrega el slug a los datos del bloque al azar (`SocioAzar.u`). Las dos tarjetas siguen dando el mismo HTML (lo compara `tests/tarjeta.test.ts`).

### 3. Grillas y superficies

- Toda grilla de tarjetas pasa a `gap-4` (hoy `gap-3`) y vive sobre `bg-gris`, para que las tarjetas blancas se despeguen, como en la ficha. El llamado de pedido sigue abajo, en su propia superficie.
- **Excepción: la grilla del inicio** queda con `gap-4` pero sobre blanco, porque la sección que sigue ("pasos") ya es gris y las dos se juntarían.
- La fila de píldoras deslizable del inicio (`.fila-rubros`, hoy con estilos locales en `index.astro`) pasa a `global.css` como `.fila-pildoras`, para usarla también en las ciudades. El inicio cambia solo el nombre de la clase.

### 4. `/rubro/<rubro>`

- La cabecera de color con trama queda igual.
- Debajo del buscador, si el rubro tiene pymes en alguna ciudad con página propia, una fila **"Por ciudad"** (`.fila-pildoras`) con chips (`.chip`) que llevan el ícono `mapa`, el nombre de la ciudad y la cantidad, con link a `/ciudad/<ciudad>/<rubro>`. Sale del helper nuevo `ciudadesDelRubro(ciudades, rubroSlug)` en `src/lib/ciudades.ts` (orden por cantidad y nombre), aplicado a `ciudadesConSocios` de las fichas que no son de muestra, igual que las páginas de ciudad; así nunca apunta a una página que no existe. Sin ciudades, no hay fila.
- La grilla va en una banda `bg-gris`.

### 5. `/ciudad/<ciudad>/<rubro>`

- Cabecera igual a la de `/rubro/<rubro>`: banda `sobre-rubro` con el color del rubro y `TramaRubro`, migas sobre color, ícono del rubro y `.h1` "{rubro} en {ciudad}", la cantidad y el link "Todas las pymes de {rubro}" (blanco, subrayado, `min-h-11`).
- Grilla en banda `bg-gris` y después el llamado de pedido.

### 6. `/ciudad/<ciudad>`

- Cabecera en `bg-superficie`: migas, `Encabezado` con volanta "📍 Ciudad" (emoji con texto) y el titular de hoy.
- Debajo del titular, **"Elegí un rubro"**: `PildoraRubro` de cada rubro de la ciudad, con su cantidad, en `.fila-pildoras`. `PildoraRubro` suma un prop opcional `href` (por defecto `/rubro/<slug>`) para apuntar a `/ciudad/<ciudad>/<rubro>`.
- La grilla de tarjetas va en banda `bg-gris`.
- **Sale** la sección del final "Por rubro en {ciudad}" con `TileRubro`: las píldoras de arriba llevan a las mismas páginas y se ven antes (ver D-046).

### 7. `/ciudad`

Cada ciudad pasa a ser una `a.tarjeta` (sube al pasar, ya está en `global.css`) con un círculo de 40 px `accion-claro` con el ícono `mapa` en `accion`, el nombre en Bricolage 800 y "N pymes" abajo. La grilla va sobre `bg-gris`, `gap-4`.

### 8. `/compran`

- Cada pyme que compra pasa a ser `.tarjeta.tarjeta-socio.rubro-<slug>` (la misma franja de color), con `data-compradora`. `loQueCompran` suma `rubro` (slug) a `Compradora`.
- Nombre (link a la ficha, Bricolage 800) y ciudad como hoy.
- "Busca" sigue como rótulo; cada cosa que busca pasa de viñeta a etiqueta chica (`rounded-full`, fondo `--rubro-claro`, `text-sm font-semibold`, sin hover: no es un control).
- Grilla `gap-4` sobre `bg-gris`.

### 9. `/buscar`

Solo cambia el contenedor: las grillas de resultados y de "También te puede servir" pasan a `gap-4`. Las tarjetas llegan nuevas por `tarjetaHtml`. La página queda sobre papel (no se agrega banda gris: los filtros y el estado viven en el mismo bloque).

## Qué no cambia

Datos, orden de las listas, buscador, sinónimos, filtros, analítica (`data-evento`, `data-termino`), `validate:build` (mínimo de 3 tarjetas por ciudad, secciones vacías, links), slugs y redirecciones, la ficha y el JSON-LD.

## Decisiones propuestas

Los números son los próximos libres al 19/12; si otra parte del 19/12 los tomó antes, la tarea de cierre usa los siguientes.

| # | Decisión | Por qué |
|---|---|---|
| D-046 | **En `/ciudad/<ciudad>` los rubros pasan arriba, como píldoras, y se saca la grilla de rubros del final.** En `/rubro/<rubro>` se suma la fila "Por ciudad". | Quien entra a una ciudad quiere filtrar enseguida, desde el celular, sin bajar toda la lista. Las píldoras llevan a las mismas páginas que las baldosas. |
| D-047 | **Cada tarjeta de pyme lleva el color de su rubro** (franja arriba, fondo del logo y punto), en todos los listados, la búsqueda, el inicio y "Otras pymes del rubro". | El color del rubro ya es la identidad de la ficha y de la portada; en las listas ayuda a ver de un vistazo qué es cada pyme. |

## Pruebas

- `tests/rubros-css.test.ts` (nuevo): `cssRubros()` trae una regla por rubro con su `color` y `claro`, y cada slug cumple `/^[a-z0-9-]+$/`.
- `tests/ciudades.test.ts`: `ciudadesDelRubro` devuelve solo las ciudades con ese rubro, con la cantidad del rubro (no la de la ciudad), en orden por cantidad y nombre; lista vacía si no hay.
- `tests/tarjeta.test.ts`: lo de hoy, más que la tarjeta lleva `rubro-<slug>` y el punto, y que Astro y el navegador siguen dando el mismo HTML.
- `tests/cruce.test.ts`: `loQueCompran` suma `rubro`.
- Cadena completa; capturas del pliegue a 390 y 1440 de `/rubro/alimentos`, una ciudad, un rubro en ciudad, `/ciudad`, `/compran` y `/buscar?q=joyas`.
