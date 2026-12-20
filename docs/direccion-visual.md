# Dirección visual · Estilo A, colorido y plano

## 0. Estilo A (D-056 y D-057, 20/12/2026)

Inspirado en Too Good To Go. Lo que manda hoy; lo de abajo (paleta, rubros, oscuro) sigue valiendo salvo donde esta sección lo cambia.

- **Un color por bloque, de lado a lado.** Cada sección tiene un solo fondo plano: terracota (`accion`) en el hero y el llamado final, crema (`fondo-pagina` `#FAF4EE`) en la frase y los pasos, `superficie` en "Al azar", `gris` en rubros, `coral` en la cinta de socios. En la ficha, la cabecera va en el color plano del rubro. Las secciones se separan por cambio de fondo, nunca por líneas ni degradés.
- **Titulares angostos y en mayúscula** (Bricolage 800, `Encabezado.astro`). Sobre fondo claro el `<b>` va en `accion-texto` con subrayado `sol`; sobre un bloque de color el `<b>` va en `sol`. Sobre terracota la volanta es crema con texto `tinta` y la bajada va en `blanco`.
- **`.frase`:** una frase grande de peso normal (Bricolage 500, de 28 a 48 px), sin `<b>`. Una por página como mucho.
- **Cintas** (`Cinta.astro`): una fila de palabras que corre de lado a lado, `aria-hidden`, con la lista real en otra parte de la página. Tonos `tinta`, `terracota` y `coral`; `gigante` para la de socios. Quieta con `prefers-reduced-motion: reduce`. En oscuro la `cinta-tinta` pasa a `superficie` con borde.
- **Píldoras planas:** botones (`.boton`) y chips (`.chip`, `.chip-crema` sobre terracota) con `--radius-full`, sin sombra. Cada bloque repite como mucho dos CTA de la lista de `CLAUDE.md`.
- **Logos montados** (`.logo-montado`): el logo del socio con borde `superficie` de 3 px, radio 18 px, un poco girado (−4° a −6°) y la única sombra del sitio. Se monta sobre el borde inferior del bloque (hero del inicio, cabecera de la ficha).
- **Tarjeta v2** (`TarjetaSocio`): franja del rubro arriba, logo montado, nombre, descripción corta, hasta 3 productos, datos (ciudad, abierto) y el WhatsApp chico.
- **Sin emojis** (D-057): solo los íconos de línea de `src/components/iconos.ts`, siempre con texto al lado.
- **Ficha en dos columnas** desde 64 rem: el contenido a la izquierda y la tarjeta de contacto (WhatsApp, Llamar, Cómo llegar, Guardar) a la derecha, fija al bajar. En el celular el contacto va primero y la barra de WhatsApp abajo.

## Historia: la propuesta "Colorida y alegre"

Base para los mockups de la Fase 4. Sale de las respuestas del dueño en el checkpoint 0 (ESTADO.md): colorida y alegre, paleta nueva, se habilitan radios grandes, sombras, degradés, movimiento sutil, ilustraciones, emojis y modo oscuro. Se mantienen el contraste AA, los controles ≥ 44 px, el texto ≥ 12 px y los colores solo por tokens. Contrastes calculados con un script (fórmula WCAG), no a ojo.

## 1. Paleta base (reemplaza papel/beige/terracota)
| Token propuesto | Valor | Uso | Contraste medido |
|---|---|---|---|
| `--color-fondo` | `#F6F5FB` | fondo general (blanco lavanda, no beige) | tinta 16,67:1 |
| `--color-superficie` | `#FFFFFF` | tarjetas | tinta 18,07:1 |
| `--color-texto` (tinta) | `#16132B` | texto, bandas oscuras | — |
| `--color-secundario` | `#4B4766` | texto secundario | 8,78:1 blanco · 8,10:1 fondo |
| `--color-primario` (`accion`) | `#AD4325` | acción principal (terracota; antes violeta `#5B2EEA`) | texto blanco 5,82:1 |
| `--color-primario-hover` (`accion-hover`) | `#8F361D` | hover/pressed | 7,74:1 |
| `--color-primario-claro` (`accion-claro`) | `#FBECE5` | fondos de chips, selección | tinta 15,69:1 |
| `--color-sol` | `#FFC93C` | acento alegre (badges, estrellas, subrayados) | con tinta 11,76:1 (nunca texto blanco) |
| `--color-coral` | `#FF7A59` | acento 2, ilustraciones | con tinta 7,04:1 |
| `--color-menta` | `#3DDC97` | "abierto ahora" de fondo | con tinta 10,22:1 |
| `--color-whatsapp` | `#0B7A43` | botón WhatsApp | texto blanco 5,41:1 |
| `--color-borde-control` | `#8883A3` | bordes de campos | 3,61:1 sobre blanco, 3,03:1 sobre gris (≥ 3:1) |
| `--color-marca` | `#E30613` | solo el sello (el logo usa `logo-*`, D-058) | — |
| `--color-logo-rojo` | `#D52B1E` (en oscuro `#F0473A`) | toldos pares del logo de la ronda (D-058); sobre bandas de tinta, siempre `#F0473A` (`logo-rojo-oscuro`) | — |
| `--color-logo-azul` | `#0038A8` (en oscuro `#5B8DEF`) | toldos impares y "Pymes" del logo; sobre bandas de tinta, siempre `#5B8DEF` (`logo-azul-oscuro`) | — |

Degradé de marca (permitido ahora): `linear-gradient(135deg, var(--color-accion) 0%, #D6246E 100%)`, solo para fondos grandes con texto blanco en peso ≥ 700 y tamaño ≥ 24 px (el rosa da 4,84:1 con blanco).

### Modo oscuro (a elección, con el botón del pie)
Fondo `#121022`, superficie `#1C1930`, texto `#F3F1FF` (16,77:1), secundario `#B9B4D6` (8,58:1 sobre superficie) y acento terracota aclarada `#F29A7E` (8,64:1 sobre el fondo).

**Terracota en lugar del violeta** (19/12/2026, plan `2026-12-19-inicio-b-y-terracota`): el color de acción pasó de violeta a terracota en los dos modos. El degradé del hero (`hero-desde` → `hero-hasta`) se reemplazó por terracota plana con D-056 (blanco 5,82:1). La terracota queda cerca de Alimentos (`#C2410C`); no se tocó ningún rubro ni la `marca`.

A elección (D-052): el sitio arranca siempre en claro y el botón "Usar modo oscuro" del pie (con ícono de luna) lo prende (prendido dice "Usar modo claro", con ícono de sol; sin `aria-pressed`) (queda en `localStorage.tema`; un script en el `<head>` de `Base.astro` lo aplica antes de pintar). Los colores son los de D-051. Sale solo del bloque `:root[data-tema="oscuro"]` de `src/styles/tokens.css`, dentro de `@media screen` para que el cartel y los stickers se impriman en claro: los mismos tokens con otro valor. Las pocas reglas de `global.css` que cambian en oscuro cuelgan de `:where([data-tema="oscuro"])`, sin sumar especificidad. `tests/contraste.test.ts` calcula el contraste de los pares de tokens en los dos modos y `e2e/oscuro.e2e.ts` recorre las pantallas clave en oscuro y en claro.

Excepción (D-059): la crema no cambia en oscuro. La píldora de la cabecera de la ficha, la volanta del hero y `boton-crema` la siguen usando, con texto `tinta`, que da buen contraste.

**Tokens nuevos** (fijos o con valor oscuro):

| Token | Claro | Oscuro | Para qué |
|---|---|---|---|
| `--color-blanco` | `#FFFFFF` | `#FFFFFF` (fijo) | texto sobre terracota, WhatsApp, rubro y bandas; fondo del sello |
| `--color-tinta` | `#16132B` | `#16132B` (fijo) | texto sobre `sol`, `menta`, `coral`, `resaltado` y velos blancos |
| `--color-banda` | `#16132B` | `#2A1A15` (terracota muy oscura) | fondo de `.banda-oscura` (hero, llamados, pie) |
| `--color-accion-texto` | `#AD4325` | `#F29A7E` | links, texto terracota, `<b>` del titular, `.numero-paso`, foco y bordes de selección |
| `--color-velo` | `rgb(255 255 255 / .8)` | `rgb(18 16 34 / .6)` | píldoras translúcidas de la cabecera de la ficha |

`--color-sobre-color` es `var(--color-blanco)`. `--color-accion` (relleno de botones y chips activos) no cambia: el botón terracota se ve igual en los dos modos; solo la terracota como texto o línea pasa a `accion-texto`.

**Valores oscuros de los tokens que ya existían** (fórmula WCAG, con script):

| Token | Claro | Oscuro | Contrastes en oscuro |
|---|---|---|---|
| `papel` | `#F6F5FB` | `#121022` | texto 16,77 · secundario 9,41 · meta 7,86 · accion-texto 8,64 |
| `superficie` | `#FFFFFF` | `#1C1930` | texto 15,30 · secundario 8,58 · meta 7,17 · accion-texto 7,88 |
| `gris` | `#ECEAF5` | `#262240` | texto 13,60 · secundario 7,62 · meta 6,38 · accion-texto 7,00 |
| `beige` | `#FFF6DB` | `#2A2416` | texto 13,83 · secundario 7,75 · meta 6,48 · accion-texto 7,12 |
| `texto` | `#16132B` | `#F3F1FF` | — |
| `secundario` | `#4B4766` | `#B9B4D6` | — |
| `meta` | `#5E5A78` | `#A9A4C8` | — |
| `borde` | `#E3E0F0` | `#2E2A4A` | adorno, sin mínimo |
| `borde-control` | `#8883A3` | `#77729A` | ≥ 3:1 sobre papel, superficie, gris y beige en los dos modos |
| `accion-claro` | `#FBECE5` | `#3A2219` | texto 13,24 · accion-texto 6,82 |
| `linea-oscura` | `#2E2A4A` | `#4A2E24` | `sobre-oscuro-suave` encima 6,19 |
| `sobre-oscuro-suave`, `accion-sobre-oscuro` | `#B9B4D6`, `#F29A7E` | iguales | 8,40 y 7,72 sobre la banda |
| `sol`, `coral`, `menta`, `resaltado`, `rosa`, `whatsapp`, `oliva`, `marca`, `sello` | — | iguales | con `tinta` o `blanco` encima |

Sombras en oscuro: `--shadow-tarjeta: 0 1px 2px rgb(0 0 0 / .4), 0 8px 24px rgb(0 0 0 / .35)` y `--shadow-flotante: 0 12px 32px rgb(0 0 0 / .5)`. Como casi no se ven, `.tarjeta`, `.tarjeta-socio` y `.chip` suman un borde de 1 px `borde`. Las superficies se siguen separando por cambio de fondo: `papel` → `superficie` → `gris` aclaran de a poco y la banda es terracota muy oscura.

**El rubro en oscuro.** El color plano con texto blanco y la trama no cambian (cabeceras de rubro, `TileRubro`, `PildoraRubro`, franja de la tarjeta, `.punto-rubro`). El "claro" del rubro no sirve con texto claro encima, así que `global.css` define `--rubro-suave`: `--rubro-claro` en claro y `color-mix(in srgb, var(--rubro) 30%, var(--color-superficie))` en oscuro (≥ 11,07:1 con `texto` en los 18 rubros). Lo usan la cabecera de la ficha, las píldoras de "Lo que ofrece" y las de `/compran`. El marco del logo del socio (`.marco-avatar`) sigue con `--rubro-claro`, porque muchos logos son oscuros.

**Marca.** El logo de Entre Pymes (D-058) es una ronda de 4 toldos en el rojo y el azul de la bandera, con "Entre **Pymes**" en Bricolage 800; en oscuro y en el pie usa `logo-rojo-oscuro` y `logo-azul-oscuro`. Los trazos viven en `src/components/marca.ts`; el favicon y los íconos se generan con `node scripts/iconos.mjs`. El sello va sobre `blanco` fijo, con texto `sello` y borde `marca`.

**Lo que no cambia:** las portadas (Satori), el QR, el kit para imprimir y los colores de `src/data/rubros.ts`. Solo `COLOR_PAPEL_OSCURO` (`#121022`, para el `theme-color` oscuro) vive fuera del CSS.

**Al escribir código:** texto terracota con `accion-texto`; sobre `sol`, `menta` o `coral`, `tinta`; sobre terracota, WhatsApp o rubro, `blanco`.

## 2. Rubros vivos (reemplaza los colores "apagados" de `src/data/rubros.ts:4`)
Cada rubro tiene un **color** (fondo con texto blanco, ≥ 4,5:1) y un **claro** (fondo con texto en tinta, ≥ 14:1). El color del rubro sobre su claro se usa solo para íconos o texto grande, porque en belleza, construcción y limpieza queda entre 3,76 y 4,16:1.

| Rubro | Color | Blanco | Claro |
|---|---|---|---|
| Alimentos y bebidas | `#C2410C` | 5,18 | `#FFEDD5` |
| Gastronomía y eventos | `#C92A2A` | 5,46 | `#FFE3E3` |
| Ropa y calzado | `#C2255C` | 5,66 | `#FFDEEB` |
| Joyas, regalos y artesanía | `#9C36B5` | 5,82 | `#F8E1FF` |
| Belleza y estética | `#D6336C` | 4,62 | `#FFE0EC` |
| Salud y mascotas | `#0B7285` | 5,59 | `#D3F9F4` |
| Construcción y ferretería | `#B35C00` | 4,72 | `#FFF0C2` |
| Madera y muebles | `#A0522D` | 5,62 | `#FBE6D4` |
| Automotor | `#1864AB` | 6,09 | `#DBEDFF` |
| Industria y metalúrgica | `#495057` | 8,18 | `#E9ECEF` |
| Tecnología | `#3B5BDB` | 5,67 | `#E0E7FF` |
| Imprenta, publicidad y diseño | `#C2185B` | 5,87 | `#FCE4EF` |
| Legal y contable | `#364FC7` | 6,77 | `#E3E8FF` |
| Consultoría y servicios a empresas | `#6741D9` | 6,30 | `#EAE2FF` |
| Limpieza y fumigación | `#0C7C9E` | 4,78 | `#D5F3FB` |
| Agro y jardín | `#237A35` | 5,38 | `#DDF7D8` |
| Comercio y distribuidoras | `#9A5B00` | 5,43 | `#FFF1CC` |
| Otros servicios | `#5F3DC4` | 7,12 | `#ECE6FF` |

## 3. Forma
- Radios: `--radius-sm 8px` (campos), `--radius-full` para botones y chips (D-056), `--radius-lg 20px` (tarjetas), `--radius-xl 28px` (cabecera de ficha, hero) y `--radius-full` para píldoras y badges.
- Sombras: con D-056 el sitio es plano; solo llevan sombra los logos montados (y la barra flotante de WhatsApp, que tapa contenido).
- Movimiento: 150–220 ms `cubic-bezier(.2,.8,.2,1)` al tocar (scale .98) y al aparecer (fade + 8 px). Todo dentro de `@media (prefers-reduced-motion: no-preference)`. Sin librerías: CSS puro y una IntersectionObserver de pocas líneas si hace falta.
- Ilustraciones: una por rubro, plana, a 2–3 colores (el color del rubro, su claro y sol o coral), para la cabecera de las fichas sin fotos y los estados vacíos. En los mockups se dibujan con SVG inline simple.
- Íconos: sin emojis (D-057). Íconos de línea de `src/components/iconos.ts`, siempre con texto al lado: el ícono nunca carga el significado solo.

## 4. Tipografía: 3 combinaciones para elegir (DECIDIDO SIN EL USUARIO, revisable)
| Opción | Titulares y nombres | Texto | Carácter |
|---|---|---|---|
| **A (recomendada)** | Bricolage Grotesque 800 | Manrope 400–700 (la actual) | Expresiva y amable, con personalidad de mercado. Cambia poco el código |
| B | Unbounded 700 | Inter 400–600 | Redondeada y ancha: muy "app", juvenil |
| C | Manrope 800 | Manrope | Sin fuentes nuevas, solo más grande y con más peso. El cambio más chico |

Escala propuesta para la ficha en el celular: nombre de la pyme 40 px (A) con interlineado 1,0 y tracking −0,03em; secciones 24 px/800; cuerpo 17 px.

## 5. La ficha: estructura propuesta en la Fase 4 (390 px; la de hoy está en la sección 0)
1. **Cabecera "hero" a sangre** con el color del rubro de fondo (o el degradé rubro→rubro oscuro). Si hay fotos: carrusel con scroll-snap a 4:3, con los puntos encima. Si no hay fotos: ilustración grande del rubro. Logo de 96 px con borde blanco de 4 px y sombra, montado entre la cabecera y el cuerpo.
2. Nombre enorme, frase y una fila de **badges píldora**: rubro · Abierto ahora (menta) · Socia · Verificada · Desde 2009.
3. **WhatsApp** a todo el ancho, 56 px, con radio de 14 y sombra. Debajo, tres acciones redondas con ícono (Llamar, Cómo llegar, Guardar).
4. **"Lo que vende"**: carrusel horizontal de tarjetas (foto o ícono del producto, nombre) en vez de pastillas grises.
5. Bloques con **superficies distintas**: "Ahora mismo" en el claro del rubro, "Pyme a pyme" en tinta (banda oscura, es la oportunidad), "Cómo comprar" en blanco y "Confianza" con preguntas en acordeón.
6. "Pasá el dato" baja a una tarjeta chica ("Compartí esta ficha"). El QR y las descargas pasan al kit del dueño de la ficha.
7. Barra fija de WhatsApp flotante (píldora con sombra) que aparece cuando el botón principal sale de la pantalla.
