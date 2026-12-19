# Reporte del modo nocturno · 18/12/2026

(El reporte anterior quedó en la historia de git.)

## 1. Resumen

- La parte 1 del rediseño (base visual colorida y alegre) quedó hecha en `dev`: paleta violeta, amarilla y coral; Bricolage Grotesque en los titulares; botones, tarjetas y chips con sombras y radios grandes; rubros con colores vivos.
- Se sacaron las reglas automáticas de diseño (colores solo por tokens, contraste AA, 12 px). CLAUDE.md, README y D-043 ya hablan del rumbo nuevo.
- La cadena completa pasa: lint, check, 548 tests, build de 669 páginas y validate:build.

## 2. Qué se hizo

| Paso | Commit | Qué |
|---|---|---|
| Spec | 7aaf25c | `docs/superpowers/specs/2026-12-18-rediseno-parte-1-base-design.md` |
| Merge programado | — | La cadena pasó en un checkout limpio de dev, así que main pasó a 7aaf25c y se subieron main y dev. Fue un fast-forward con `git fetch . dev:main`, porque había trabajo sin commitear. |
| T1 Tokens y fuentes | 1188501 | Valores nuevos en `tokens.css`, tokens nuevos (`accion-claro`, `sol`, `coral`, `menta`, `rosa`), radios de 8 a 28 px, sombras y `@fontsource-variable/bricolage-grotesque`. |
| T3 Rubros | cb2abe1 | 18 colores vivos más su `claro` en `rubros.ts`. `colores.ts` y los SVG de muestra quedaron con la paleta nueva. |
| T2 Componentes | 3086641 | `.boton`, `.campo`, `.tarjeta`, `.chip`, titulares en 800 con `<b>` violeta y subrayado `sol`, volanta en píldora y filete amarillo. |
| T4 Reglas y docs | ada630a | Se borraron `check-tokens` y `check-contrast`, el script `lint:tokens` y su paso del CI. Se actualizaron CLAUDE.md, README, ROADMAP, el aviso en REBRAND y D-043. La guía visual pasó a `docs/direccion-visual.md`. |
| T5 Verificación | — | Cadena completa en verde. Capturas del primer pliegue a 390 y 1440 px en `ux-audit/capturas/despues-parte-1/` (inicio, buscar, rubros, alimentos, una ficha y sumate). Revisé a mano el inicio, la ficha y la portada de Instagram, y se ven bien. |
| T6 Cierre | (este commit) | ROADMAP, este reporte y la memoria. |

### Parte 2 · Inicio y búsqueda, "buscá de una"

| Paso | Commit | Qué |
|---|---|---|
| Spec y plan | 3e7537f | `docs/superpowers/specs/2026-12-18-rediseno-parte-2-inicio-busqueda-design.md` y su plan. |
| T1 y T2 | 5415500 | Inicio: hero con degradé violeta y manchas de color, titular "¿Qué estás **buscando?**", buscador en píldora blanca, fila "O elegí un rubro" con `PildoraRubro` ordenada por cantidad (en el celular se desliza de costado) y "Probá con" más chico. Pymes al azar suben debajo del hero y los pasos pasan a tarjetas. `/buscar` sin búsqueda muestra todos los rubros y "Probá con", y la isla los oculta al escribir. Sugerencias con radio grande y sombra. |
| T3 Verificación | (cierre) | Lint, check, 548 tests, build de 669 páginas y validate:build en verde. En 390×844 el buscador arranca en y=256 (objetivo: menos de 300) y la fila de rubros en y=437, adentro del primer pliegue. Capturas en `ux-audit/capturas/despues-parte-2/`. Corrección: la volanta ya no se estira a todo el ancho. |

### Parte 3 · La ficha

| Paso | Commit | Qué |
|---|---|---|
| Spec y plan | 9948b40 | `docs/superpowers/specs/2026-12-18-rediseno-parte-3-ficha-design.md`. |
| T1–T5 | (este commit) | Cada ficha toma el color de su rubro (`--rubro`, `--rubro-claro`). Cabecera: panel de color con el avatar montado sobre la portada, rubro en píldora, nombre en Bricolage y "Desde" y el lugar como chips. Cada bloque va en una tarjeta blanca sobre fondo gris con su ícono en un círculo del color del rubro (`TituloFicha.astro`). Al pie, "Otras pymes de {rubro}": hasta 4, primero las de la misma ciudad (`src/lib/otras.ts`, con 5 tests). |

### Parte 4 · Qué es Elegí Pyme (19/12)

| Paso | Commit | Qué |
|---|---|---|
| T1 | 6ad17f9 | `src/data/que-es.ts` (hechos y preguntas, escritos una sola vez) y `que-es` como slug reservado. |
| T2 | b52639d | JSON-LD de `/que-es`: `AboutPage`, `FAQPage`, `Dataset` y el mismo `Organization` del sitio. |
| T3 | 5f64b7d | Página `/que-es` y su entrada en el sitemap. |
| T4 | 5f738b5 | Links desde el pie, el inicio, `/prensa`, `llms.txt` y `llms-full.txt`. |
| Revisión | 5fd57ce | Arreglos de la revisión. |
| T5 Cierre | (este commit) | Cadena en verde: lint, check, 566 tests, build de 670 páginas y validate:build. D-044 y D-045 en `docs/decisiones.md`; dos filas nuevas en `docs/claims.md` ("directorio de pymes de Paraguay" y "cada ficha dice si es socia"). Capturas del primer pliegue de `/que-es` a 390 y 1440 en `ux-audit/capturas/despues-parte-4/` (sacadas en el cierre de la parte 6, con `libasound.so.2` bajada en `~/.cache/elegipyme-libs`). |

Espera al dueño: **la frase de "quién lo hace"** (D-045, por ejemplo "Elegí Pyme es un proyecto de Asomipymes"). Cuando la confirme, se suma a `docs/claims.md` y como pregunta en `src/data/que-es.ts`, y entra sola a la página, al JSON-LD y a `llms.txt`. También confirmar o cambiar D-044 y D-045, y mirar `/que-es` a 360 px.

### Parte 6 · Listados (19/12)

| Paso | Commit | Qué |
|---|---|---|
| T1 | 5f12e7d | `cssRubros`, `ciudadesDelRubro` y el rubro de cada compradora, con tests. |
| T2 | 831bd34 | Tarjeta de pyme con el color de su rubro: franja, marco del logo y punto. |
| T3 | e89a192 | Fila "Por ciudad" en el rubro, cabecera de color en rubro en ciudad y grillas sobre gris. |
| T4 | 1854184 | "Elegí un rubro" con píldoras en la ciudad (sin la grilla de rubros del final) y `/ciudad` con tarjetas. |
| T5 | 5fdbe10 | `/compran` con franja del rubro y etiquetas en su color claro; `/buscar` con `gap-4`. |
| Revisión | 63bb442 | Arreglos de la revisión. |
| T6 Cierre | (este commit) | Cadena en verde: lint, check, 573 tests, build de 670 páginas y validate:build. D-046 y D-047 en `docs/decisiones.md`. Capturas del primer pliegue a 390 y 1440 en `ux-audit/capturas/despues-parte-6/`. La grilla del inicio queda sobre blanco (anotado en la spec). |

Espera al dueño: confirmar o cambiar D-046 (rubros como píldoras arriba en cada ciudad) y D-047 (color del rubro en cada tarjeta).

### Parte 8 · Alta y panel (19/12)

| Paso | Commit | Qué |
|---|---|---|
| Spec y plan | a3640cb | `docs/superpowers/specs/2026-12-19-rediseno-parte-8-alta-panel-design.md` y su plan. |
| T1 | f88226c | Piezas `.opcion`, `.zona-archivo`, `.marco-vista`, `.barra-avance` y rubro elegido; opciones y vistas previas del alta con las piezas nuevas. |
| T2 | 2c71d0c | `Encabezado` enfocable, barra de avance, pasos del alta en tarjetas sobre gris y final con festejo. |
| T3 | 9db45ae | Rubros como tile con sombra y anillo, etiquetas en píldora (una sola clase), 📷 en las zonas de archivo y `summary` en violeta. |
| T4 | a2f85e8 | `/sumate` con emoji en círculo en cada tarjeta y "Cómo sumarte" sobre beige. |
| T5 | 7449a22 | `/admin` sobre gris con `Encabezado`, revisión en tarjetas y `.marco-vista`, Verificada con `.opcion`, filas de la cola con nombre en display y alertas en violeta. |
| Revisión | 2843eec | Arreglos de la revisión: prop `pieJunto` en `Base` (sin franja de papel antes del pie en `/sumate` y el alta), "Tené a mano" sobre papel, rubro elegido con borde de tinta y anillo `sol`, `.paso-circulo` en `global.css`. |
| Foco del rubro | 5d66467 | La grilla de rubros pasa de `gap-2` a `gap-4`: el contorno del foco del rubro elegido pisaba unos 3 px al de al lado. Con `gap-3` todavía se montaba; con `gap-4` queda a 2,7 px del vecino a 390 y a 1,9 a 1440. |
| T6 Cierre | (este commit) | Cadena en verde: lint, check, 573 tests, build de 670 páginas y validate:build; e2e 7 de 7 (alta y panel a 360 px). D-048 en `docs/decisiones.md`. Capturas del primer pliegue a 390 y 1440 en `ux-audit/capturas/despues-parte-8/`: `/sumate`, portada del alta, paso 1 con Alimentos elegido y con el foco encima, y `/admin` (cáscara: sin Functions dice "No se pudo cargar la lista", como siempre en local). |

**Factura queda para la parte 5.** El `fieldset` de factura del paso 5 (`data-factura`, `error-factura`) no se tocó: lo rehace la parte 5 ("factura por defecto"), que tiene que armarlo con la clase `.opcion`. Hasta entonces son las dos únicas opciones del alta con el estilo viejo (`tarjeta flex min-h-11`). Ya está hecho: ver la parte 5.

Pendientes chicos (de la revisión, sin arreglar):

- M7: el envoltorio gris de `/admin` suma `min-h-dvh`, que no estaba en el plan. Se deja: el panel va sin pie (`desnudo`) y así el gris llega abajo de la pantalla aunque la cola esté vacía (se ve en la captura de 1440).
- Rubro elegido sin ✓: la revisión lo sugirió como opcional y no se sumó, porque es una decisión de diseño. Hoy el elegido se distingue por el borde de tinta, el anillo amarillo y la escala.

Espera al dueño: confirmar o cambiar D-048 (panel con los componentes nuevos, sin emojis, degradés ni movimiento de más; el alta, alegre) y mirar el alta y el panel a 360 px.

### Parte 5 · Factura por defecto (19/12)

| Paso | Commit | Qué |
|---|---|---|
| T1 | c3bde35 | `motivoSinFactura` en los datos privados (tabla `privados`, solo lo ve el panel), regla `faltaMotivoSinFactura` y la fila "Por qué no da factura" en el panel. |
| T2 | 2484fbd | El servidor pide el motivo si la pyme no da factura y lo descarta si da. |
| T3 | e08e297 | El alta arranca con "Sí, doy factura" marcado (con `.opcion`); con "No", el paso 6 pide el motivo. |
| T4 | 11c0750 | Contador "Casi todas dan factura: N de M" en el inicio y en `/prensa`, solo con 10 pymes o más y el 80 % de **todas** (las que no tienen el dato cuentan en contra). Fila nueva en `docs/claims.md`. |
| Revisión | 638c9fa | El nivel de la ficha ya no depende de la factura (regla aparte, `faltaFactura`): una ficha vieja sin el dato no baja de nivel al editarla. Contador sin cortes feos a 360 px, un solo error por motivo vacío y dos e2e nuevos. |
| T5 Cierre | (este commit) | Cadena en verde: lint, check, 593 tests, build de 670 páginas y validate:build; e2e 9 de 9. D-049 en `docs/decisiones.md` (D-046 a D-048 ya las usaban las partes 6 y 8; el código, la spec y el plan quedaron con D-049). Capturas del primer pliegue a 390 y 1440 en `ux-audit/capturas/despues-parte-5/`: paso 5 con "Sí" marcado y paso 6 con "No" y el campo del motivo. |

Qué queda:

- **Las fichas viejas no tienen el dato.** No se tocan y no se muestran como que facturan. El dato se carga cuando la pyme o el panel lo completen.
- **El texto del contador no sale todavía**: necesita 10 pymes reales o más y que el 80 % de todas dé factura. Con las fichas de ejemplo no aparece.

Pendientes chicos (de la revisión, sin arreglar):

- **Factura editable en el panel**: hoy el panel muestra el motivo pero no deja cambiar Sí/No. Va en un ticket aparte (`factura` en `edicion.ts`).
- **M-4 a medias**: el e2e prueba que con "No" se ve el campo del motivo, pero no que no deje enviar sin él (habría que recorrer el alta entera con "No"). La regla está cubierta por pruebas unitarias del paso 6 y del servidor.
- **M-5**: si la pyme pasa de "No" a "Sí" y vuelve a "No", pierde el motivo que había escrito. Se acepta: es su propio navegador y el motivo se descarta igual al enviar con "Sí".
- **Una aserción movida en la revisión**: `ficha-esquema` ya no pide la factura en `solicitudSchema`, la pide `faltaFactura` (alta, formulario y servidor la siguen exigiendo). Conviene que alguien lo mire.

Espera al dueño: confirmar o cambiar D-049 (factura por defecto, motivo privado y el umbral del contador).

### Parte 7 · El blog (19/12)

| Paso | Commit | Qué |
|---|---|---|
| T1 | 2aa9aa5 | Colección `blog` en `src/content/blog/` (Markdown con `titulo`, `bajada`, `fecha`, `imagen` e `imagenAlt` opcionales y `borrador`), helper `src/lib/blog.ts` y la nota de arranque "Cómo encontrar una pyme y escribirle directo", en borrador. `blog` queda como slug reservado. |
| T2 | bfefd44 | `/blog` y `/blog/<nota>` con JSON-LD `Blog` y `BlogPosting`, estilo `.nota` y borradores con `noindex` y el aviso "Borrador: no sale en el sitio" fuera de producción. |
| T3 | e25b20c | Link "Blog" en el pie, `/blog` en el sitemap y sección `## Blog` en `llms.txt`, solo si hay notas publicadas. |
| T4 | c175544 | `validate:build` frena en producción un borrador, una nota sin `noindex` o un borrador en el sitemap o en `llms.txt`. El README explica cómo escribir una nota. |
| Revisión | bda18d4 | En producción los borradores ni entran a la colección, así su imagen no sube a `dist/_astro`, con un control nuevo en `validate:build`. Tarjeta de borrador marcada y frenada en producción, fecha solo `AAAA-MM-DD`, palabras prohibidas con límite de palabra y `alt=""` en la imagen de la tarjeta. |
| T5 Cierre | (este commit) | Cadena en verde: lint, check, 625 tests, build de 672 páginas y validate:build; e2e 9 de 9. D-050 en `docs/decisiones.md` (spec corregida). Capturas del primer pliegue a 360 y 1440 de `/blog` y de la nota en `ux-audit/capturas/despues-parte-7/`, sin desborde horizontal. |

Prueba a mano con la nota publicada (M5 de la revisión): en una copia temporal le saqué `borrador` a la nota y corrí build y validate:build en modo normal (OK, 672 páginas) y con `CF_PAGES=1 CF_PAGES_BRANCH=main PERMITIR_EJEMPLO=1` (OK, 659 páginas). En los dos salen `/blog` y la nota (sin `noindex` ni aviso de borrador), el link "Blog" en el pie, las dos URL en el sitemap y la sección `## Blog` en `llms.txt` con el link y la bajada. Después volví la nota a borrador: el build de producción da OK con 657 páginas, sin `dist/blog`, sin blog en el sitemap, en `llms.txt` ni en el pie. El árbol quedó limpio.

Qué queda:

- **La primera nota espera al dueño.** Está en borrador: en producción no sale `/blog`, ni el link del pie, ni el sitemap, ni `llms.txt`. Cuando el dueño la lea y la apruebe, se le borra la línea `borrador: true` y sale todo junto.

Pendientes chicos (de la revisión, sin arreglar):

- **M8, la miga larga a 360 px**: en la nota, el título largo baja a otra línea con su `›` suelto (se ve en la captura de 360). Es del componente `Migas`, no del blog. Se podría recortar el título en la miga o mostrar solo Inicio › Blog en el celular.
- **El control de imágenes del blog** (`validate:build`) supone que Astro no deja en `dist/_astro` el original de una imagen que solo se usa optimizada. Si una versión nueva de Astro lo deja, el control frena el build y hay que revisarlo. También podría dar un falso positivo si una imagen del blog se llama igual que otro archivo sin usar del sitio.
- **La fecha con hora**: el esquema pide `AAAA-MM-DD`, pero un YAML con hora que cae justo a la medianoche UTC (por ejemplo `2026-12-18T21:00:00-03:00`) pasa como el día 19, porque el YAML ya lo entrega como fecha. Es raro y el README pide `AAAA-MM-DD`.

Espera al dueño: confirmar o cambiar D-050 (blog en Markdown, sin `/blog` hasta que haya notas publicadas) y leer la primera nota para sacarle el `borrador`.

### Parte 9 · Modo oscuro (19/12)

**Dónde está:** `main` tiene todo el rediseño, partes 1 a 9: el dueño aprobó pasarlo el 19/12/2026.

| Paso | Commit | Qué |
|---|---|---|
| Spec y plan | 435b1cb | `docs/superpowers/specs/2026-12-19-rediseno-parte-9-modo-oscuro-design.md` y su plan. |
| T1 | 860392e | Bloque `@media (prefers-color-scheme: dark)` en `tokens.css` con los valores oscuros, tokens nuevos (`blanco`, `tinta`, `banda`, `accion-texto`, `velo`) y `tests/contraste.test.ts`, que calcula el contraste de los pares de tokens en los dos modos. El borde de los campos en claro pasó de `#8C87A8` a `#8883A3` (2,87 → 3,03:1 sobre `gris`). |
| T2 | fc09321 | Detector de contraste en el navegador (`e2e/apoyo/contraste.ts`) y `e2e/oscuro.e2e.ts`, que recorre las pantallas clave a 360 px. |
| T3 | 0a13404 | `Base.astro` (`color-scheme` y `theme-color` doble), CSS global y componentes comunes en oscuro; el logo queda rojo y blanco y el sello, sobre blanco. |
| T4 | 314f468 | La ficha: cabecera y píldoras de "Lo que ofrece" con `--rubro-suave` (el rubro al 30 % sobre la superficie), `.dato-cabecera` con `velo`. |
| T5 | a99b640 | Alta, panel, blog, `/compran`, ciudades y 404 en oscuro; la lista de pendientes del e2e quedó vacía. |
| Revisión | d07e73a | El detector mide también el texto sobre degradés (solo saltea fotos y `url(…)`); la franja de la tarjeta pasó a un `::before`; el e2e corre las mismas 18 pantallas también en claro; `alta.e2e.ts` y `panel.e2e.ts` miden el contraste en oscuro en cada paso (`contrasteEnOscuro`); más casos en el test de contraste (velo por rubro, hero, `.chip-claro`). |
| T6 Cierre | (este commit) | Cadena en verde (ver abajo). D-051 en `docs/decisiones.md`, "Modo oscuro" completo en `docs/direccion-visual.md`, una línea en CLAUDE.md, EP-105 en el ROADMAP. Capturas a 360 y 1440, en claro y en oscuro, en `ux-audit/capturas/despues-parte-9/`. |

Verificación del cierre: lint, check (0 errores), 665 tests, build de 672 páginas y validate:build (200 fichas, 4 de muestra) en verde; e2e 49 de 49 (las 18 pantallas en oscuro y en claro, más alta y panel con el oscuro medido en cada paso). Capturas del primer pliegue de las 9 pantallas del plan a 360 y 1440, en claro y en oscuro (36): sin desborde horizontal, el logo se ve rojo y blanco sobre oscuro, y las de claro de `/blog` y de la nota dan iguales byte a byte a las de la parte 7.

Las portadas, el QR y los colores de `src/data/rubros.ts` no cambiaron: `git diff origin/main -- src/lib/portadas src/lib/compartir.ts src/data/rubros.ts` sale vacío.

Lo que decidí sin el dueño (a confirmar por el dueño):

- Los valores oscuros que faltaban en la guía: `gris` `#262240`, `beige` `#2A2416`, `meta` `#A9A4C8`, `borde` `#2E2A4A`, `borde-control` `#77729A`, `accion-claro` `#2C2356`, `linea-oscura` `#3A3370`.
- Las bandas (hero, llamados, pie) en violeta profundo `#2A2257`, no negras.
- El botón violeta queda igual en oscuro; solo el violeta como texto pasa a `#A48BFF`.
- El rubro "suave" en oscuro es el rubro al 30 % sobre la superficie; el marco del logo del socio sigue claro.
- El sello queda sobre blanco.
- Volvió un test de contraste, acotado a los pares de tokens (D-043 había sacado `check-contrast`).

Cambios que tocan el claro:

- **El borde de los campos** (`borde-control`): estaba en 2,87:1 sobre `gris`, por debajo del 3:1. Pasó a `#8883A3` (3,03:1). Casi no se nota.
- **La volanta "Lo que busca"** (`PymeAPyme.astro`, la caja blanca dentro de la banda, en la ficha con pedido): heredaba el fondo de la volanta de la banda y quedaba gris sobre gris oscuro, con 1,55:1. Ahora es la volanta común (violeta sobre violeta claro). Lo encontró el e2e en claro.

Detalles que quedan así:

- **En oscuro, la franja de color de la tarjeta tapa los 6 px de arriba del borde de 1 px.** La franja se ve hasta el borde. No se nota sobre el color.
- **Antialias en las esquinas de las tarjetas en claro** (≤ 6/255 por canal), por la franja en `::before`. No se ve.

Pendientes chicos (de la revisión, sin arreglar):

- **La espera de 1 s de `contrasteEnOscuro`** (`e2e/apoyo/contraste.ts`): si una transición de color no termina en ese tiempo, mide con el color a mitad de camino (lo más probable, un falso positivo). Se podría cambiar por `document.getAnimations()` filtrando las `CSSTransition` y llamando a `.finish()`, que deja todo en su valor final sin depender del reloj.
- **El selector de "Lo que busca"** (`.banda-oscura .bg-superficie .volanta`) depende de la clase `bg-superficie` de la caja: si alguien la cambia, vuelve el problema. El e2e en claro lo atrapa.

Espera al dueño: confirmar o cambiar D-051 y lo marcado arriba.

### Modo oscuro a elección (19/12)

El dueño: "No me gusta el modo oscuro. Ponele modo claro default y que la gente con un toggle elija si quiere oscuro". El botón va abajo, en el pie (D-052, EP-106). Plan: `docs/superpowers/plans/2026-12-19-modo-oscuro-a-eleccion.md`.

| Tarea | Commit | Qué |
|---|---|---|
| T1 | 3be576d | Los bloques oscuros de `tokens.css` y `global.css` pasan de `@media (prefers-color-scheme: dark)` a `:root[data-tema="oscuro"]` y a `:where([data-tema="oscuro"]) …` (sin sumar especificidad). `Base.astro`: `color-scheme` claro, un solo `theme-color` y un script inline que prende el oscuro guardado antes de pintar. |
| T2 | 64d1836 | Isla `src/islands/tema.ts` y botón "🌙 Usar modo oscuro" / "☀️ Usar modo claro" en la franja de abajo del pie (al principio "Oscuro"/"Claro" con `aria-pressed`; lo cambió la revisión), 44 px; oculto sin JS. Guarda `localStorage.tema`; no va a la analítica. |
| T3 | 7fa6c6d | El e2e prende el oscuro con `localStorage.tema` (y `contrasteEnOscuro`, con el atributo); pruebas nuevas: con el sistema en oscuro arranca en claro, el botón prende, sigue al navegar y vuelve, y sin JS no se ve. |
| Arreglo T2 | a90a0f8 | `validate:build` no deja emojis en el HTML de las fichas y el "🌙" salía en todas: ahora el emoji lo agrega la isla (el botón está oculto sin JS). La regla no se tocó. |
| T4 | (este commit) | D-052, D-051 marcada, guía visual, CLAUDE.md, ROADMAP (EP-106) y este reporte. |

El claro no cambió: capturas a 360 px de 11 pantallas, antes y después, iguales píxel a píxel hasta la franja de abajo del pie, donde ahora está el botón (a 360 px pasa a su propia línea: la página crece 56 px). Con el sistema en oscuro, el sitio da las mismas capturas que en claro; con `tema=oscuro`, las mismas que el oscuro de antes.

Verificación: lint, check (0 errores), 665 tests, build de 672 páginas y validate:build (200 fichas, 4 de muestra) en verde; e2e 52 de 52 (las 18 pantallas en oscuro y en claro con el botón incluido en el detector de contraste, alta y panel, y las 3 pruebas nuevas).

Arreglado en la revisión: el botón decía "Oscuro" ↔ "Claro" con `aria-pressed` y el lector de pantalla leía "Claro, botón, presionado". Ahora dice la acción ("Usar modo oscuro" ↔ "Usar modo claro"), sin `aria-pressed`. La revisión también dejó el oscuro solo en pantalla (el cartel y los stickers se imprimen en claro) y hace que "atrás" (bfcache) y las otras pestañas tomen la elección nueva.

## 3. Decisiones

- **Spec y plan de la parte 1 dados por aprobados.** El dueño aprobó el enfoque ("cambiar valores, no nombres de tokens") y después pasó a modo nocturno, que no deja preguntar.
- **Se mantienen los nombres de los tokens** (`accion`, `oliva`, `beige`…) aunque el color ya no coincida con el nombre. Cambiarlos obligaba a tocar cientos de archivos; se puede renombrar después.
- **El alto mínimo de 44 px queda** en `.boton`, `.campo` y `.chip`, aunque ahora sea solo una recomendación: no cuesta nada y sirve en el celular.
- **La guía visual va en `docs/direccion-visual.md`** y no en `ux-audit/`, porque `ux-audit/` no se commitea y CLAUDE.md la cita.
- **Los titulares van en un solo peso (800):** se dejó el estilo 300 + 800.

- **Parte 2 dada por aprobada** por "arrancá y hacelo de manera autónoma"; desde el 18/12 el dueño pidió que decida yo lo que falte aprobar y lo cuente al final.
- **Sin punto de color en las sugerencias:** el dato de rubro de la sugerencia es texto, y sumar el color agrandaba el índice. Quedó solo el estilo nuevo de la lista.
- **El subagente de T1 se cayó por contexto**, así que T1 y T2 las hice en la sesión principal en vez de lanzar otro.

- **Parte 3 aprobada por mí** (pedido del dueño). Sumé "Otras pymes de {rubro}" al pie: la ficha terminaba en un callejón sin salida.
- **El merge programado de esta tanda** movió main a 7f82d01 (partes 1 y 2) con la cadena en verde en un worktree limpio.

## 4. Hallazgos

- Astro 7 no arranca con el Node por defecto (22.23.3): pide 22.23.4 o más. Uso `~/.nvm/versions/node/v22.24.0/bin`.
- `tests/fichas-muestra.test.ts` compara los SVG de muestra con `colores.ts`. Se actualizaron los SVG; la aserción no se tocó.
- Los auditores de UX se caían porque leían capturas de página entera. Ahora se usan solo capturas del primer pliegue (quedó anotado en la memoria).

## 5. Qué falló

- La auditoría de UX se cortó a mitad (los 5 auditores se quedaron sin contexto) y la reemplazó el plan de rediseño.

## 6. Pendientes que esperan al dueño

1. ~~El merge programado corría `pnpm lint:tokens`~~: resuelto, el dueño aprobó el prompt nuevo sin ese paso.
2. Mirar la parte 1 en `dev` (o en main después del merge) y decir si el rumbo va.
3. Mirar las partes 2 (inicio y `/buscar`), 3 (ficha), 4, 5 (factura por defecto), 6, 7 (blog), 8 (alta y panel) y 9 (modo oscuro: tocá "🌙 Usar modo oscuro" abajo en el pie).
7. Confirmar o cambiar D-051 (modo oscuro) y lo marcado "a confirmar por el dueño", incluida la volanta "Lo que busca", que cambió en claro.
5. Confirmar o cambiar D-049 (factura por defecto).
6. Confirmar o cambiar D-050 (blog) y leer la primera nota (`src/content/blog/como-encontrar-una-pyme.md`) para sacarle el `borrador`.
4. `main` tiene todo el rediseño, partes 1 a 9: el dueño aprobó pasarlo el 19/12/2026.

## 7. Cómo verificar

```sh
export PATH=$HOME/.nvm/versions/node/v22.24.0/bin:$PATH
pnpm lint && pnpm check && pnpm test && pnpm build && node scripts/validate-build.mjs
pnpm preview   # mirar /, /buscar/?q=joyas, /avans/ y /sumate/
```

Sin verificar: el modo oscuro en un celular de verdad (se probó con Playwright), `/admin` con fichas cargadas (en local solo se ve la cáscara) y los pasos 2 a 6 del alta (los recorre el e2e, pero no se capturaron) y lectores de pantalla.
