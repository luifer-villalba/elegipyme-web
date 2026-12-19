# Rediseño parte 9 · Modo oscuro

Fecha: 2026-12-19. Estado: aprobada por mí, según el pedido del dueño del 19/12 ("hacé todo de manera autónoma"). Lo que decidí sin él está marcado **(a confirmar)** y resumido al final.

## Problema

El dueño habilitó el modo oscuro en el checkpoint 0 (`docs/direccion-visual.md`, "Modo oscuro (respetando `prefers-color-scheme`)") y el `ROADMAP.md` lo deja para después de las 8 partes del rediseño (D-043). Hoy el sitio no tiene nada de oscuro: solo el favicon cambia a blanco (D-042). Quien tiene el celular en oscuro ve un sitio blanco que encandila.

Lo ya decidido, que se respeta tal cual:

| Rol | Oscuro | Contraste medido |
|---|---|---|
| fondo (`papel`) | `#121022` | — |
| superficie | `#1C1930` | — |
| texto | `#F3F1FF` | 16,77:1 sobre fondo |
| secundario | `#B9B4D6` | 8,58:1 sobre superficie |
| acento violeta (texto) | `#A48BFF` | 6,87:1 sobre fondo |

## Qué no se hace

- **Sin interruptor manual ni JS nuevo.** El modo lo elige el sistema (`prefers-color-scheme: dark`), como dice la dirección visual. Nada se guarda en `localStorage`.
- **Portadas OG, QR, carteles y kit no cambian.** Salen de `src/styles/colores.ts` y `src/data/rubros.ts` (Satori, `qrcode`, `src/lib/compartir.ts`), no del CSS: se ven igual en los dos modos. El QR en pantalla queda negro sobre blanco para que se pueda escanear.
- **El modo claro no cambia.** Ningún valor claro de `tokens.css` se toca. Las capturas del modo claro tienen que dar igual que antes.
- **Las fotos y los logos de los socios no se tocan** (sin filtros ni inversiones).

## Diseño

### 1. Cómo se arma: los mismos tokens, otro valor

- En `src/styles/tokens.css`, después del `@theme`, un bloque `@media (prefers-color-scheme: dark) { :root { … } }` que redefine solo las variables `--color-*` y `--shadow-*` que cambian. Las utilidades de Tailwind 4 (`bg-papel`, `text-texto`, etc.) ya leen `var(--color-…)`, así que cambian solas. Hay que confirmar en `dist/_astro/*.css` que el bloque queda después del `:root` del tema y gana (si Tailwind lo mete en `@layer theme`, igual sirve porque va después).
- `:root { color-scheme: light dark; }` y `<meta name="color-scheme" content="light dark">` en `Base.astro`: los campos nativos, la barra de scroll y el autocompletar del navegador acompañan.
- `<meta name="theme-color">` doble, con `media="(prefers-color-scheme: light)"` → `COLOR_PAPEL` y `media="(prefers-color-scheme: dark)"` → `COLOR_PAPEL_OSCURO` (`#121022`, nuevo en `colores.ts`). Es el único color oscuro que vive fuera del CSS.
- Los colores siguen saliendo solo de tokens. Los `rgb(255 255 255 / …)` y `#fff` sueltos que hoy hay en componentes (`PildoraRubro`, `ficha/Cabecera`, `index.astro`) pasan a tokens.

### 2. Tokens nuevos (fijos o con valor oscuro)

Hoy `--color-texto` hace dos trabajos: es el color del texto y el fondo de las bandas oscuras. Y `--color-sobre-color` es `var(--color-superficie)`. En oscuro las dos cosas se rompen (la banda se volvería clara y el texto de los botones, oscuro). Se separan:

| Token nuevo | Claro | Oscuro | Para qué |
|---|---|---|---|
| `--color-blanco` | `#FFFFFF` | `#FFFFFF` (fijo) | texto sobre violeta, WhatsApp, rubro y bandas; las rayas blancas del toldo del logo; el fondo del sello |
| `--color-tinta` | `#16132B` | `#16132B` (fijo) | texto sobre colores vivos que no cambian: `sol`, `menta`, `coral`, `resaltado` y los velos blancos sobre fotos o rubro |
| `--color-banda` | `#16132B` | `#2A2257` | fondo de `.banda-oscura` (hero, llamados, pie) |
| `--color-accion-texto` | `#5B2EEA` | `#A48BFF` | links, texto violeta, `<b>` del titular, `.numero-paso`, anillos de foco y bordes de selección |
| `--color-velo` | `rgb(255 255 255 / .8)` | `rgb(18 16 34 / .6)` | las píldoras translúcidas de la cabecera de la ficha (`.dato-cabecera`), con texto `texto` |

- `--color-sobre-color` pasa a ser `var(--color-blanco)`.
- `--color-accion` (relleno de botones y chips activos, con texto blanco 6,95:1) **no cambia en oscuro**: el botón violeta se ve igual en los dos modos. Lo que cambia es el violeta usado como **texto o línea**, que pasa a `--color-accion-texto` (el `#5B2EEA` daría 2,46:1 sobre la superficie oscura). **(a confirmar)**
- `--color-texto` queda solo para texto (y para el cuadradito de `ComoComprar` y la viñeta de `/prensa`, que en oscuro se invierten y siguen bien).

### 3. Valores oscuros de los tokens que ya existen

Calculados con la fórmula WCAG (luminancia relativa sRGB) con un script, no a ojo. Los nuevos, que no estaban en la dirección visual, son **(a confirmar)**.

| Token | Claro (sin cambio) | Oscuro | Contrastes en oscuro |
|---|---|---|---|
| `papel` | `#F6F5FB` | `#121022` | texto 16,77 · secundario 9,41 · meta 7,86 · accion-texto 6,87 |
| `superficie` | `#FFFFFF` | `#1C1930` | texto 15,30 · secundario 8,58 · meta 7,17 · accion-texto 6,27 |
| `gris` | `#ECEAF5` | `#262240` | texto 13,60 · secundario 7,62 · meta 6,38 · accion-texto 5,57 |
| `beige` | `#FFF6DB` | `#2A2416` | texto 13,83 · secundario 7,75 · meta 6,48 · accion-texto 5,66 |
| `texto` | `#16132B` | `#F3F1FF` | — |
| `secundario` | `#4B4766` | `#B9B4D6` | — |
| `meta` | `#5E5A78` | `#A9A4C8` | — |
| `borde` | `#E3E0F0` | `#2E2A4A` | adorno, sin mínimo |
| `borde-control` | `#8C87A8` | `#77729A` | 4,15 papel · 3,78 superficie · 3,36 gris · 3,42 beige (≥ 3:1) |
| `accion-claro` | `#E9E3FF` | `#2C2356` | texto 12,71 · accion-texto 5,21 |
| `linea-oscura` | `#2E2A4A` | `#3A3370` | secundario/`sobre-oscuro-suave` encima 5,60 (volanta de la banda) |
| `sobre-oscuro-suave` | `#B9B4D6` | igual | 7,21 sobre la banda oscura |
| `accion-sobre-oscuro` | `#A48BFF` | igual | 5,27 sobre la banda oscura |
| `sol`, `coral`, `menta`, `resaltado`, `rosa`, `whatsapp`, `oliva`, `marca`, `sello` | — | iguales | con `tinta` encima (sol 11,76; resaltado 14,01) o `blanco` (WhatsApp 5,41; oliva 5,59) |

Sombras en oscuro: `--shadow-tarjeta: 0 1px 2px rgb(0 0 0 / .4), 0 8px 24px rgb(0 0 0 / .35)`, `--shadow-flotante: 0 12px 32px rgb(0 0 0 / .5)`, `--shadow-boton` igual que en claro. Como en oscuro la sombra casi no se ve, las tarjetas (`.tarjeta`, `.tarjeta-socio`, `.chip`) suman en oscuro un borde de 1 px `--color-borde`.

### 4. Superficies: se siguen separando por cambio de fondo

En oscuro, `papel` → `superficie` → `gris` aclaran de a poco (1,10 y 1,23:1 contra el fondo) y la banda es violeta profunda (`#2A2257`, 1,30:1 contra el fondo, con más color que las otras). Así las secciones se distinguen sin líneas, como en claro. El hero y los llamados siguen siendo "la banda oscura": en oscuro se ven violeta, no negros, para que no desaparezcan contra el fondo. **(a confirmar)**

### 5. Rubros y tramas

- **Color plano del rubro con texto blanco: igual en los dos modos.** Los 18 colores dan entre 4,62 y 8,18:1 con `blanco`, y el blanco ya no depende de `superficie`. Cabecera de `/rubro/<rubro>`, de `/ciudad/<ciudad>/<rubro>`, `TileRubro`, `PildoraRubro`, franja de `.tarjeta-socio` y `.punto-rubro`: sin cambios visuales.
- **Tramas: sin cambios.** Son trazos blancos al 22 % encima del color plano; el texto sigue yendo sobre el color plano, nunca sobre la trama.
- **El "claro" del rubro no sirve en oscuro** (fondo pastel con texto claro encima). Se suma en `global.css` una variable derivada: `--rubro-suave: var(--rubro-claro)` en claro y, en oscuro, `color-mix(in srgb, var(--rubro) 30%, var(--color-superficie))`. Con texto `#F3F1FF` encima da como mínimo 11,07:1 en los 18 rubros. La usan la cabecera de la ficha (`.identidad`), las píldoras de "Lo que ofrece" (`QueOfrece`), las de `/compran` y el fondo de `PildoraRubro` donde lleve texto. **(a confirmar)**
- **Excepción: `.marco-avatar` sigue con `--rubro-claro` en oscuro** (cuadro claro detrás del logo del socio), porque muchos logos son oscuros sobre transparente y se perderían. Si dentro hay iniciales, van en `tinta`.

### 6. Marca, logo y sello

- Logo (`Logo.astro`): el contorno y los ladrillos ya usan `currentColor` (claro en oscuro). Las rayas blancas del toldo pasan de `fill-superficie` a `fill-blanco`; los dos paños rojos siguen en `marca`. Así se ve como en D-042: rojo y blanco sobre fondo oscuro.
- Favicon: ya cambia a blanco en pestañas oscuras (D-042). Sin cambios.
- Sello "Socio Asomipymes": fondo `blanco` fijo, texto `sello` y borde `marca` en los dos modos (el `#B0040E` sobre la superficie oscura no llega a AA). El rojo sigue solo en el logo y el sello.

### 7. Detalles

- `mark` del buscador: fondo `resaltado`, texto `tinta`.
- Foco: `outline` de 3 px en `texto` (se aclara solo) o `accion-texto`; en bandas y sobre rubro, `blanco`.
- Píldoras de borrador (`/blog`) y emojis de `/que-es` sobre `sol`, `menta`, `coral`: texto `tinta`.
- `.boton-secundario` (fondo `accion-claro`): texto `accion-texto`.
- Imágenes vacías (`bg-gris` detrás de una foto que carga): siguen con `gris`.
- `/admin` y `/sumate/cargar` heredan los tokens; no llevan reglas propias.

## Pruebas

- **`tests/contraste.test.ts` (nuevo).** D-043 sacó `check-contrast`; este test no vuelve a controlar el diseño entero, solo los pares texto/fondo de los tokens, en los dos modos. Lee `src/styles/tokens.css` (los valores del `@theme` y los del bloque oscuro) con un parser chico, calcula el contraste con la fórmula WCAG 2.x (`src/lib/contraste.ts`, nuevo, función pura reusada por el e2e) y exige ≥ 4,5:1 para texto y ≥ 3:1 para `borde-control` y el anillo de foco. La lista de pares está en el test y sale de las tablas de esta spec. También controla los 18 rubros: `blanco` sobre `color` (claro y oscuro) y `texto` oscuro sobre `color-mix(rubro 30 %, superficie)`, con la mezcla calculada igual que el navegador (`in srgb`: promedio de los valores sRGB sin linealizar).
  - **Hallazgo del modo claro, fuera de esta parte:** `borde-control` sobre `gris` da 2,87:1 en claro (el comentario de `tokens.css` dice que llega a 3:1). Esta parte no toca el claro; el par queda fuera del test y anotado en `REPORTE.md` para el dueño.
  - **Reemplazado (19/12, T1):** se arregla en esta parte. `borde-control` claro pasa de `#8C87A8` a `#8883A3` (lo mínimo para 3:1: 3,03 sobre gris, 3,61 superficie, 3,33 papel) y el par entra al test en los dos modos.
- **`e2e/oscuro.e2e.ts` (nuevo).** Playwright con `colorScheme: 'dark'`, a 360 px, en: `/`, `/buscar?q=joyas`, una ficha de ejemplo (`/don-rubio-panificados`, confirmado en `dist/`), `/rubro/alimentos`, `/sumate`, `/sumate/cargar`, `/que-es`, `/blog` y `/blog/como-encontrar-una-pyme` (el e2e compila sin producción, así que el borrador existe). Para cada elemento visible con texto propio: color del texto contra el primer fondo sólido de sus ancestros (si antes aparece una imagen o un degradé, se salta: texto sobre foto o sobre el degradé de marca); falla si da < 4,5:1 (< 3:1 si es texto grande: ≥ 24 px, o ≥ 18,66 px en negrita). El mensaje de error dice página, selector, texto, colores y contraste. Además: `body` tiene fondo `#121022` en oscuro y `#F6F5FB` con `colorScheme: 'light'` (el claro no cambió).
- `tests/rubros-css.test.ts` no cambia (`cssRubros` sigue igual).
- Capturas en oscuro y en claro a 360 y 1440 de las pantallas clave.

## Decisión nueva (D-051, copiada a `docs/decisiones.md` en el cierre, T6)

| # | Decisión | Por qué |
|---|---|---|
| D-051 | **Modo oscuro automático, sin interruptor** (19/12/2026). Sigue a `prefers-color-scheme` con los valores de `docs/direccion-visual.md` y los que completa la parte 9 (gris `#262240`, beige `#2A2416`, meta `#A9A4C8`, borde de controles `#77729A`, banda `#2A2257`). Los botones violeta y los colores de rubro con texto blanco no cambian; el violeta como texto pasa a `#A48BFF`; el claro del rubro se reemplaza por una mezcla del rubro al 30 % con la superficie; el logo del socio sigue sobre su claro; el sello queda sobre blanco. Portadas, QR y kit no cambian. Un test calcula el contraste de los tokens en los dos modos y un e2e recorre las pantallas clave en oscuro. | Lo pidió el dueño en el checkpoint 0. Sin JS ni interruptor no hay nada que guardar ni que cargar, y el sitio respeta lo que la persona eligió en el celular. |

## Lo que decidí sin el dueño

1. Valores oscuros que faltaban: `gris`, `beige`, `meta`, `borde`, `borde-control`, `accion-claro`, `linea-oscura`, y la banda en violeta `#2A2257`.
2. El botón violeta queda igual en oscuro; solo el violeta como texto se aclara.
3. Rubro "suave" en oscuro = rubro al 30 % sobre la superficie; el marco del logo del socio sigue claro.
4. El sello queda sobre blanco en oscuro.
5. Vuelve un test de contraste, acotado a los pares de tokens (D-043 había sacado `check-contrast`).
6. ~~El par `borde-control` sobre `gris` en claro (2,87:1) no se arregla en esta parte.~~ Reemplazado en T1: se oscureció a `#8883A3` (3,03:1).
