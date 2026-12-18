# Rediseño, parte 1: base visual nueva

Fecha: 18/12/2026 · Estado: para revisar por el dueño

## Por qué

El dueño dice que el sitio "parece una página del 2015", que la ficha es triste y que todo pesa igual. Quiere un sitio moderno, colorido y alegre, con una paleta nueva, y pidió sacar de raíz las reglas de diseño sobrio, incluidos los chequeos automáticos de contraste, 44 px y 12 px. La dirección visual completa está en `ux-audit/direccion-visual.md`.

Esta es la primera de ocho partes (ver "Las otras partes"). Cambia la base que usan todas las pantallas, sin tocar todavía la estructura de ninguna. Con esta parte terminada, el sitio entero ya cambia de color, de forma y de tipografía de una sola vez.

## Enfoque

Se cambian los **valores** de los tokens y se dejan los **nombres** (`papel`, `accion`, `texto`…). Así, los ~17 archivos que usan esos nombres toman el estilo nuevo sin editarlos uno por uno, y ninguna pantalla queda a medio migrar en dev. Renombrar los tokens queda para después, si hace falta.

El modo oscuro queda fuera de esta parte: se hace cuando todas las pantallas estén rediseñadas.

## 1. Tokens (`src/styles/tokens.css`)

### Colores que cambian de valor
| Token | Antes | Después | Rol nuevo |
|---|---|---|---|
| `papel` | `#F5F3EE` | `#F6F5FB` | fondo general, blanco lavanda |
| `superficie` | `#FFFFFF` | `#FFFFFF` | sin cambios |
| `gris` | `#ECE9E2` | `#ECEAF5` | hover y fondos neutros |
| `beige` | `#F1ECE2` | `#FFF6DB` | superficie cálida (sol claro) |
| `texto` | `#1C1F23` | `#16132B` | tinta, también para bandas oscuras |
| `secundario` | `#4A4F55` | `#4B4766` | |
| `meta` | `#61666C` | `#5E5A78` | |
| `sobre-oscuro-suave` | `#C9C3B8` | `#B9B4D6` | |
| `accion-sobre-oscuro` | `#E8835C` | `#A48BFF` | |
| `linea-oscura` | `#3B3F45` | `#2E2A4A` | |
| `borde` | `#DDD8CE` | `#E3E0F0` | |
| `borde-control` | `#8A8377` | `#8C87A8` | |
| `accion` | `#B3431F` | `#5B2EEA` | acción principal, violeta |
| `accion-hover` | `#9E3C1F` | `#4820C9` | |
| `whatsapp` | `#1E6B47` | `#0B7A43` | |
| `whatsapp-hover` | `#175538` | `#096236` | |
| `oliva` | `#5C6B4E` | `#0B7285` | avatares de iniciales |
| `resaltado` | `#FFE58A` | `#FFE08A` | |
| `marca`, `sello` | | sin cambios | logo y sello |

### Tokens nuevos
`accion-claro #E9E3FF`, `sol #FFC93C`, `coral #FF7A59`, `menta #3DDC97`, `rosa #D6246E`.

### Forma
- Radios: `sm 8px`, `md 14px`, `lg 20px`, `xl 28px` (nuevo), `full`.
- Sombras (se sacan de `initial`):
  - `--shadow-tarjeta: 0 1px 2px rgb(22 19 43 / .06), 0 8px 24px rgb(22 19 43 / .08)`
  - `--shadow-boton: 0 2px 0 rgb(22 19 43 / .12), 0 6px 16px rgb(91 46 234 / .22)`
  - `--shadow-flotante: 0 12px 32px rgb(22 19 43 / .18)`
- Movimiento: `--ease-rebote: cubic-bezier(.2,.8,.2,1)` y `--dur-corta: 180ms`.

### Tipografía
- `--font-display: "Bricolage Grotesque", "Manrope", system-ui, sans-serif`. Se agrega `@fontsource-variable/bricolage-grotesque` (un solo archivo, pesos 200–800).
- `--font-sans` sigue siendo Manrope. Se deja de importar el peso 300: ya no se usa.
- La escala y los roles fluidos (`titular`, `h1`, `h2`, `bajada`) se mantienen. El titular sube un escalón: `clamp(2.5rem, 1.8rem + 3vw, 4rem)`.

## 2. Componentes (`src/styles/global.css`)
- `.boton`: radio `md` (14 px), peso 800, `--shadow-boton` en el principal y el de WhatsApp. Al tocar, `transform: scale(.97)` con transición (solo con `prefers-reduced-motion: no-preference`). El alto mínimo de 44 px se mantiene, porque es la medida cómoda de un dedo.
- `.boton-secundario`: fondo `accion-claro`, texto `accion` y sin borde.
- `.campo`: radio `sm`. El foco con anillo de 3 px en `accion`.
- `.tarjeta`: radio `lg`, `--shadow-tarjeta` y sin borde. Si es un link, sube 2 px al pasar el mouse.
- `.chip`: píldora con fondo `superficie`, sombra suave y sin borde. Activo (`aria-pressed`): fondo `accion` y texto blanco.
- Titulares (`.titular`, `.h1`, `.h2`): Bricolage Grotesque 800 de punta a punta, porque se deja la firma de "300 con la palabra en 800". La parte en `<b>` va en `accion` con un subrayado grueso de `sol` (`text-decoration` de 0,18 em, separado 0,08 em). En `.banda-oscura`, el `<b>` va en `accion-sobre-oscuro`.
- `.titulo-seccion`: Bricolage 800.
- `.filete`: barra de 48 × 6 px, radio `full`, en `sol`.
- `.volanta`: píldora chica con fondo `accion-claro`, texto `accion`, 12 px en 800 y mayúsculas. En banda oscura: fondo `linea-oscura`, texto `sobre-oscuro-suave`.
- `.numero-paso`: Bricolage en `accion`.

## 3. Rubros (`src/data/rubros.ts`)
- Los 18 colores pasan a los vivos de `ux-audit/direccion-visual.md` §2.
- Campo nuevo `claro: string` en `Rubro`, con el claro de cada rubro. Esta parte solo lo agrega; lo usan las partes 2 y 3.
- Se cambia el comentario de cabecera: ya no pide "color apagado".

## 4. Colores fuera del CSS (`src/styles/colores.ts`)
`COLOR_TEXTO` y `COLOR_PAPEL` pasan a los valores nuevos. Las portadas de Satori, el QR, `theme-color`, el kit y las imágenes del formulario los toman solos.

## 5. Reglas que se van
- Se borran `scripts/check-tokens.mjs`, `scripts/check-contrast.mjs`, el script `lint:tokens` de `package.json` y el paso "Colores y contraste" de `.github/workflows/ci.yml`.
- Se quita `lint:tokens` de la cadena "antes de commitear" en README.md, ROADMAP.md y REPORTE.md. Los planes viejos de `docs/superpowers/plans/` no se tocan, porque son historia.
- `CLAUDE.md`:
  - Salen de "Reglas que se controlan solas" los colores por tokens, el texto mínimo y el contraste.
  - "Diseño sobrio" pasa a "Diseño: colorido y alegre", con lo que se permite (color, radios grandes, sombras, degradés, emojis con texto al lado, movimiento suave) y un remite a `ux-audit/direccion-visual.md`.
  - Se actualizan "Titulares en dos pesos" y "Controles de 44 px…" según lo nuevo.
  - "Colores nuevos" queda como recomendación (primero en tokens) y no como regla.
- `REBRAND.md`: un aviso arriba que dice "Reemplazado por D-043 (18/12/2026) en lo visual. El ángulo y los CTAs siguen".
- `docs/decisiones.md`: D-043 "Diseño colorido y alegre, sin reglas automáticas de diseño", con su porqué, y "Reemplazada por D-043" en la parte visual de las decisiones que correspondan.
- README.md §rubros: ya no pide "apagado, sin pasteles".
- La memoria `elegipyme-rumbo-visual-moderno` ya lo registra.

## 6. Lo que no cambia
- `validate:build`: datos privados, links rotos, relleno, slugs, og:image y JSON-LD.
- Pruebas del buscador y del resto de vitest. Las de Playwright que comparen un color o una clase se ajustan a los valores nuevos, sin borrarlas.
- La regla de datos privados, "nada de relleno", los slugs y QR, la analítica sin datos personales y el voseo.
- La estructura de las páginas: se rediseñan en las partes 2, 3, 6 y 8.

## 7. Cómo se prueba
- `pnpm lint && pnpm check && pnpm test && pnpm build && pnpm validate:build` en verde.
- Capturas a 390 y 1440 px de inicio, buscar, una ficha de muestra, un rubro y sumate (solo el primer pliegue), comparadas con las de `ux-audit/capturas/`. A ojo: nada desbordado, los botones legibles y los titulares en Bricolage.
- Una portada de Satori y un QR generados, abiertos para ver los colores nuevos.

## Las otras partes (cada una con su spec y su plan)
2. Home y buscador: se busca de una. 3. Ficha nueva. 4. "Qué es Elegí Pyme" y fuentes para IA. 5. Factura por defecto. 6. Listados. 7. Blog. 8. Alta y panel con el estilo nuevo. Después, el modo oscuro.
