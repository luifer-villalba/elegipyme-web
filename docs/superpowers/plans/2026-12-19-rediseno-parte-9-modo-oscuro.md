# Plan · Rediseño parte 9 · Modo oscuro

Spec: `docs/superpowers/specs/2026-12-19-rediseno-parte-9-modo-oscuro-design.md`.

Cada tarea la hace un agente nuevo (sonnet), con menos de ~100 mil tokens. Antes de empezar: leé `CLAUDE.md` y la spec. Leé los archivos largos por partes (`grep -n`, `sed -n`; `global.css` tiene ~600 líneas). Salidas de pruebas con `tail`/`grep`. Al terminar cada tarea: `pnpm lint && pnpm check && pnpm test` en verde y commit en `dev` con mensaje en voseo ("Rediseño parte 9 Tn: …").

Reglas de todas las tareas:
- **El modo claro no cambia.** Ningún valor claro de `tokens.css` se toca; un reemplazo de clase tiene que dar el mismo color en claro (por ejemplo `text-accion` → `text-accion-texto` es `#5B2EEA` en los dos casos).
- Colores solo por tokens; nada de `#hex` ni `rgb()` nuevos fuera de `tokens.css` y `colores.ts`.
- Sin JS nuevo en `src/islands/` ni interruptor.
- Para mirar en oscuro a mano: Chrome DevTools → Rendering → `prefers-color-scheme: dark`, o Playwright con `colorScheme: 'dark'`.

## Tareas

- [x] **T1 Contraste calculado y tokens oscuros.**
  - `src/lib/contraste.ts` (nuevo, sin imports de Node: lo usa también el e2e): `hexARgb`, `luminancia(rgb)` (WCAG 2.x, sRGB linealizado con 0,04045), `contraste(a, b)`, `mezclarSrgb(a, b, p)` (igual que `color-mix(in srgb, a p%, b)`: promedio de los valores sRGB sin linealizar) y `componer(frente, alfa, fondo)` para colores con transparencia.
  - `src/styles/tokens.css`:
    - Tokens nuevos dentro del `@theme` con su valor claro: `--color-blanco: #FFFFFF`, `--color-tinta: #16132B`, `--color-banda: #16132B`, `--color-accion-texto: #5B2EEA`, `--color-velo: rgb(255 255 255 / .8)`. `--color-sobre-color: var(--color-blanco)`.
    - Después del `@theme`: `:root { color-scheme: light dark; }` y `@media (prefers-color-scheme: dark) { :root { … } }` con los valores oscuros de las secciones 2 y 3 de la spec (papel, superficie, gris, beige, texto, secundario, meta, borde, borde-control, accion-claro, linea-oscura, banda, accion-texto, velo y las tres sombras). Nada más.
    - Corregí el comentario de arriba: hay test de contraste de tokens (`tests/contraste.test.ts`) y el modo oscuro vive en el bloque `@media`.
  - Confirmá con `pnpm build` y `grep -o "prefers-color-scheme:dark[^}]*}" dist/_astro/*.css | head` que el bloque sale después del `:root` del tema.
  - `src/styles/colores.ts`: `COLOR_PAPEL_OSCURO = '#121022'` con su comentario.
  - `tests/contraste.test.ts` (nuevo):
    - Parser chico de `tokens.css`: lee `--color-*` del `@theme` (claro) y del bloque `@media (prefers-color-scheme: dark)` (oscuro = claro pisado por el oscuro). Resuelve `var(--color-…)` simples.
    - Tests de `src/lib/contraste.ts` con valores conocidos: negro/blanco 21:1, `#5B2EEA`/blanco 6,95 (2 decimales), `mezclarSrgb` de blanco y negro al 50 % = `#808080` (o `#7F7F7F` según el redondeo: fijalo y documentalo).
    - Pares de texto (≥ 4,5:1) en claro y en oscuro: `texto`, `secundario`, `meta` y `accion-texto` sobre `papel`, `superficie`, `gris`, `beige`; `texto` y `accion-texto` sobre `accion-claro`; `blanco` sobre `accion`, `accion-hover`, `whatsapp`, `whatsapp-hover`, `oliva`, `banda`; `sobre-oscuro-suave` y `accion-sobre-oscuro` sobre `banda`; `sobre-oscuro-suave` sobre `linea-oscura`; `tinta` sobre `sol`, `menta`, `coral`, `resaltado`; `sello` sobre `blanco`; `texto` sobre `velo` compuesto sobre `superficie` (oscuro).
    - Pares no texto (≥ 3:1): `borde-control` sobre `papel`, `superficie` y `beige` en los dos modos y sobre `gris` en los dos modos (cambio del 19/12: el claro pasó de `#8C87A8`, 2,87:1, a `#8883A3`, 3,03:1); `accion-texto` sobre `papel` y `superficie` (anillo de foco).
    - Rubros (`RUBROS` de `src/data/rubros.ts`): `blanco` sobre `color` ≥ 4,5; `texto` oscuro sobre `mezclarSrgb(color, superficie oscura, 0,30)` ≥ 4,5; `tinta` sobre `claro` ≥ 4,5 (marco del avatar).
    - El mensaje de cada falla dice el par, el modo y el contraste.
    - Un test más: los valores claros de los tokens que ya existían son los de hoy (lista fija en el test), para que nadie cambie el claro sin querer.

- [x] **T2 Detector de contraste en el navegador y e2e en oscuro (queda en rojo).** Cambio del 19/12 (coordinador): el e2e **no** queda en rojo, porque `dev` se sube entre tareas y la CI no puede fallar. `e2e/oscuro.e2e.ts` tiene dos listas: `PANTALLAS` (las que pasan, un test cada una) y `PENDIENTES` (las que fallan, como `test.fixme`; con `OSCURO_PENDIENTES=1` corren de verdad). T3, T4 y T5 pasan sus pantallas de una lista a la otra. Un test con `page.setContent` comprueba que el detector marca texto oscuro sobre fondo oscuro. El control de `meta[name="theme-color"][media*="dark"]` no está: lo suma T3 cuando agrega la etiqueta. La comparación de la fórmula está en `tests/contraste-detector.test.ts`.
  - `e2e/apoyo/contraste.ts` (nuevo): `revisarContraste(page)` corre en `page.evaluate` y devuelve la lista de problemas. Recorre los elementos visibles (`checkVisibility()`, tamaño > 0, sin `aria-hidden` ni `.solo-lectores`) que tienen un nodo de texto propio no vacío; toma `getComputedStyle(el).color` y sube por los ancestros hasta el primer `background-color` con alfa > 0, componiendo las transparencias. Si antes encuentra un `background-image` (foto, degradé, trama) o un `<img>`/`<picture>` debajo del texto, se saltea ese elemento. Parseá `rgb()`, `rgba()` y `color(srgb r g b / a)` (Chrome devuelve así los `color-mix`). Como `page.evaluate` no importa módulos, pasá el código de la fórmula como texto o duplicá las 10 líneas con un comentario que apunte a `src/lib/contraste.ts`; un test de vitest controla que den lo mismo en 5 pares.
  - Umbral: 4,5:1; 3:1 si el texto es grande (≥ 24 px, o ≥ 18,66 px con peso ≥ 700). Cada problema: `{ ruta, selector corto, texto (40 caracteres), color, fondo, contraste }`.
  - `e2e/oscuro.e2e.ts` (nuevo): `test.use({ colorScheme: 'dark' })` a 360 px. Un test por ruta: `/`, `/buscar?q=joyas` (esperá los resultados), `/don-rubio-panificados` (confirmá antes que existe en `dist/` con `ls dist/don-rubio-panificados`; si no, tomá el primer slug de `src/data/fichas-ejemplo.json` que esté), `/rubro/alimentos`, `/sumate`, `/sumate/cargar` (paso 0 y, tras tocar "Empezar", paso 1 con un rubro elegido), `/que-es`, `/blog`, `/blog/como-encontrar-una-pyme`. Espera `[]` y si falla imprime la tabla de problemas. Más un test: `body` con fondo `rgb(18, 16, 34)` en oscuro y `rgb(246, 245, 251)` con `colorScheme: 'light'`; y `meta[name="theme-color"][media*="dark"]` existe (este queda rojo hasta T3).
  - Corré solo este archivo: `pnpm test:e2e e2e/oscuro.e2e.ts 2>&1 | tail -80` (en segundo plano; tarda por el build). Va a fallar: **es lo esperado.** Pegá el resumen de problemas por página (cantidad y los 5 primeros) en "Avance" de este plan, para que T3 a T5 sepan qué arreglar.
  - Commit con el e2e en rojo, dicho en el mensaje ("queda en rojo hasta T5").

- [x] **T3 Base, CSS global y componentes comunes.**
  - `src/layouts/Base.astro`: `<meta name="color-scheme" content="light dark">`; dos `theme-color` con `media` (`COLOR_PAPEL` y `COLOR_PAPEL_OSCURO`).
  - `src/styles/global.css` (por partes, con `grep -n "color-"`):
    - `.banda-oscura` → fondo `var(--color-banda)`.
    - `mark` (línea ~47) → texto `var(--color-tinta)`.
    - Todo `color: var(--color-accion)` usado como texto o `outline`/`box-shadow` de foco o selección (`.boton-secundario`, `.titular b`, `.numero-paso`, `.volanta`, `.campo:focus`, `.opcion`, `.tile-rubro[aria-pressed]`, etc.) → `var(--color-accion-texto)`. Los **fondos** con `--color-accion` quedan.
    - `--rubro-suave`: en `:root` (o en las reglas que lo usan) `--rubro-suave: var(--rubro-claro)`; en `@media (prefers-color-scheme: dark)`, `--rubro-suave: color-mix(in srgb, var(--rubro) 30%, var(--color-superficie))`. Ojo: `--rubro` se define en el elemento (`style` en línea o `.rubro-<slug>`), así que `--rubro-suave` tiene que declararse en el mismo elemento o en uno de adentro, no solo en `:root`: usá un selector `[style*="--rubro"], [class*="rubro-"], .tarjeta-socio` o declaralo en cada regla que lo consume. Probalo en el navegador.
    - En oscuro, `.tarjeta`, `.tarjeta-socio` y `.chip` suman `border: 1px solid var(--color-borde)` (o `box-shadow` inset, si el borde mueve el layout).
    - `.marco-avatar` se queda con `--rubro-claro`.
  - Componentes en `src/components/` (no `ficha/`): `grep -rn -e "text-accion\b" -e "fill-superficie" -e "#fff" -e "rgb(255" -e "text-texto" -e "rubro-claro" src/components --include='*.astro'` y aplicá: `text-accion` → `text-accion-texto`; `Logo.astro` rayas del toldo `fill-superficie` → `fill-blanco`; `Sello.astro` `bg-superficie` → `bg-blanco`; `PildoraRubro.astro` `color: #fff` → `var(--color-blanco)`, `.pildora-rubro-cantidad` fondo velo blanco con texto `var(--color-tinta)` y el fondo `--rubro-claro` (si lleva texto) → `--rubro-suave`; `Avatar.astro` revisá que las iniciales sobre `rubro-claro` vayan en `text-tinta`; `src/lib/presentacion.ts` (avatares `bg-gris text-texto`, `bg-accion text-sobre-color`) queda igual.
  - Verificá: `pnpm test` (incluye `contraste.test.ts`) y `pnpm test:e2e e2e/oscuro.e2e.ts 2>&1 | tail -60`. Anotá en "Avance" cuántos problemas quedan por página. No hace falta que esté en verde.

- [x] **T4 La ficha.**
  - `src/components/ficha/*.astro` y `src/pages/[slug]/index.astro`, con el mismo `grep` de T3 en `src/components/ficha`:
    - `Cabecera.astro`: `.identidad` → `var(--rubro-suave, var(--color-gris))`; `.dato-cabecera` → `background: var(--color-velo)`. Si hay texto sobre la portada o el color del rubro, que vaya en `blanco`.
    - `QueOfrece.astro`: píldoras con `background: var(--rubro-suave, var(--color-gris))`.
    - `ComoComprar.astro`: el cuadradito `bg-texto text-superficie` queda (se invierte bien en oscuro); confirmalo en el e2e.
    - `ArmaTuPedido.astro`, `AhoraMismo.astro` (`bg-beige`, `bg-gris`, `has-checked:bg-beige`): sin cambios si el e2e no marca nada.
    - `text-accion` → `text-accion-texto` donde sea texto.
    - `src/islands/ahora.ts`, `pedido.ts`, `barra-whatsapp.ts`: si arman HTML con clases de color, mismos reemplazos (sin lógica nueva). La barra de WhatsApp flotante: fondo `whatsapp`, texto `blanco`, sombra `--shadow-flotante`.
  - Verificá con `pnpm test:e2e e2e/oscuro.e2e.ts -g ficha 2>&1 | tail -40` hasta que la ficha dé `[]`, y mirala en claro (captura a 360) para confirmar que no cambió.

- [x] **T5 Páginas: inicio, buscar, rubro, ciudad, sumate, alta, qué es, blog, prensa, compran.**
  - `grep -rn -e "text-accion\b" -e "text-texto" -e "rgb(255" -e "rubro-claro" -e "bg-sol" -e "bg-menta" -e "bg-coral" src/pages src/islands --include='*.astro' --include='*.ts'` y aplicá:
    - Texto sobre `sol`, `menta`, `coral`, `resaltado` → `text-tinta` (píldoras de borrador en `blog/[...lista].astro` y `blog/[nota].astro`; círculos de `FONDOS_EMOJI` en `que-es.astro` si llevan texto).
    - `text-accion` → `text-accion-texto`.
    - `index.astro` (~282, ~288): `rgb(255 255 255 / .12)` y `/ .22` sobre la banda → `color-mix(in srgb, var(--color-blanco) 12%, transparent)` y 22 %.
    - `compran/[...indice].astro`: `bg-(--rubro-claro)` → `bg-(--rubro-suave)`.
    - `src/islands/tarjeta-html.ts` y la isla del buscador: mismas clases que `TarjetaSocio.astro`.
    - `/admin`: solo los mismos reemplazos mecánicos, sin rediseño.
  - Corré el e2e completo en oscuro: `pnpm test:e2e e2e/oscuro.e2e.ts 2>&1 | tail -60` hasta `[]` en todas las rutas. Si un problema no se arregla con tokens (por ejemplo, texto sobre una ilustración), arreglalo con el token correcto en ese componente; **no** agregues excepciones al detector ni subas el umbral.
  - Corré también `pnpm test:e2e 2>&1 | tail -30` (alta y panel siguen en verde).

- [x] **T6 Verificación y cierre.**
  - `pnpm lint && pnpm check && pnpm test && pnpm build && pnpm validate:build && pnpm test:e2e` en verde (el e2e en segundo plano, con `tail`).
  - Capturas a 360 y 1440, **en oscuro y en claro**, de `/`, `/buscar?q=joyas`, `/don-rubio-panificados`, `/rubro/alimentos`, `/sumate`, `/sumate/cargar`, `/que-es`, `/blog` y `/blog/como-encontrar-una-pyme` (build local) en `ux-audit/capturas/despues-parte-9/` (`<pantalla>-<ancho>-oscuro.png` y `-claro.png`). Script chico de Playwright con `colorScheme`; no lo dejes en `e2e/` como prueba. Compará las de claro con `ux-audit/capturas/despues-parte-7/` y las anteriores: no tiene que cambiar nada. Revisá a 360 px que nada se desborde y que el logo se ve rojo y blanco sobre oscuro.
  - Confirmá que las portadas OG y el QR no cambiaron: `git diff main -- src/lib/portadas src/lib/compartir.ts src/data/rubros.ts` sin cambios de color.
  - `docs/direccion-visual.md`: completá "Modo oscuro" con la tabla de tokens oscuros de la spec (secciones 2 y 3), cómo se ve el rubro en oscuro y que portadas y QR no cambian.
  - Copiá D-051 de la spec a `docs/decisiones.md` con el **próximo número libre en ese momento** (si D-051 ya está tomada, el siguiente) y corregí el número en la spec.
  - `CLAUDE.md`, "Reglas que dependen de vos": una línea: "**Modo oscuro**: sale solo de `tokens.css` (`prefers-color-scheme`). Texto violeta con `accion-texto`; sobre `sol`, `menta` o `coral`, `tinta`; sobre violeta, WhatsApp o rubro, `blanco`. `e2e/oscuro.e2e.ts` lo controla."
  - `ROADMAP.md`: parte 9 (modo oscuro) hecha, con un ticket `EP-` nuevo (próximo libre). `REPORTE.md`: qué se hizo, las decisiones marcadas "(a confirmar)" en la spec y el hallazgo de `borde-control` sobre `gris` en claro (2,87:1).
  - Marcá las tareas de este plan y anotá el avance abajo.

## Avance

- 19/12: spec y plan escritos.
- 19/12, T2: ninguna pantalla pasa en oscuro; las diez quedan en `PENDIENTES`. Problemas por pantalla (cuenta con repetidos de tarjetas): rubro alimentos 92, inicio 72, buscar joyas 41, ficha 36, qué es 31, sumate 24, blog 20, nota del blog 20, cargar paso 0 19, cargar paso 1 19. Lo que más se repite: `.boton-secundario` y `.volanta` en `#5B2EEA` sobre la banda (2,04:1); el sello "Socio Asomipymes" `#B0040E` sobre la tarjeta oscura (2,33:1); `.pildora-rubro` y su cantidad con texto claro sobre `rubro-claro` (~1,05:1); la banda oscura que hoy sale `#F3F1FF` con texto blanco (1,11:1: titulares, migas, logo del pie); `<b>` de los titulares en `#5B2EEA` o `#A48BFF` sobre la banda clara; `mark` claro sobre `#FFE08A` (1,16:1); `.dato-cabecera` y el `h1` de la ficha sobre `rubro-claro`; "Borrador" sobre `bg-sol` (1,38:1); links "Leé la nota"/"Sumate" en `#5B2EEA` sobre la tarjeta (2,46:1). Detalle en `.superpowers/sdd/2026-12-19-pendientes-autonomo/P9-T2-report.md`.
- 19/12, T3: pasan a `PANTALLAS` inicio, buscar joyas, rubro alimentos, sumate, cargar paso 0 y qué es (0 problemas). Quedan en `PENDIENTES`: ficha 2 (`h1` y `.dato-cabecera` sobre `rubro-claro`, T4), cargar paso 1 1 (`summary` "Sumá hasta 2 rubros más" en `#5B2EEA`, `text-accion` en la página, T5), blog 2 ("Borrador" sobre `bg-sol` y "Leé la nota" en `#5B2EEA`, T5), nota del blog 1 ("Borrador", T5). Sumado el control de `theme-color` oscuro. El fondo del hero del inicio (`index.astro`) pasó a `--color-banda` porque el detector no lo mide (es un degradé) y en oscuro salía claro.
- 19/12, T4: la ficha da 0 en oscuro y pasa a `PANTALLAS`, junto con una segunda ficha, la de muestra con fotos (`/muestra-panificados-dona-rosa`, solo en el build local). Cambios: `.identidad` de la cabecera y las píldoras de "Qué ofrece" con `--rubro-suave`, `.dato-cabecera` con `--color-velo`, el ícono de `TituloFicha` con `--color-blanco`. Las islas (abierto ahora, armá tu pedido con un producto marcado, la barra de WhatsApp) se ven bien en oscuro sin cambios. En claro, las capturas por bloque a 360 dan idénticas byte a byte. Quedan en `PENDIENTES` cargar paso 1, blog y nota del blog (T5).
- 19/12, T5: `PENDIENTES` quedó vacía y se sacó (con el `test.fixme` y `OSCURO_PENDIENTES`). Cambios: `text-accion` → `text-accion-texto` en el alta (errores, avisos, `summary`, etiquetas de productos), el panel (`vista-panel.ts`, `revision.ts`, `admin/index.astro`), el ícono de ciudades y el de rubro, y "Leé la nota"; "Borrador" del blog con `text-tinta`; las búsquedas de `compran` con `--rubro-suave`; `chip-claro` del inicio con `color-mix` de `--color-blanco`. Pasan a `PANTALLAS`: cargar paso 1 (y con errores), blog, nota del blog, ciudades, ciudad, ciudad y rubro, prensa, lo que compran y la 404. Los pasos 2 a 6 del alta, el festejo y `/admin` (lista y revisión, con el API simulado) dan 0 en una corrida suelta; no se suman porque piden llenar el formulario, mandarlo o simular el API. En claro, las capturas a 360 dan iguales byte a byte (salvo el nombre con la hora en el alta y la sección "Al azar" del inicio).
- 19/12, revisión (d07e73a): el detector mide también los degradés; la franja de la tarjeta pasó a `::before`; las 18 pantallas corren también en claro; alta y panel miden el oscuro en cada paso. La volanta "Lo que busca" cambió en claro (1,55:1).
- 19/12, T6: cadena en verde (lint, check, 665 tests, build de 672 páginas, validate:build) y e2e. Capturas en `ux-audit/capturas/despues-parte-9/` (36, sin desborde horizontal); las de claro del blog dan iguales byte a byte a las de la parte 7. Portadas, QR y `rubros.ts` sin cambios contra `origin/main`. D-051 en `docs/decisiones.md`, "Modo oscuro" en `docs/direccion-visual.md`, línea en CLAUDE.md, EP-105 en el ROADMAP y la parte 9 en REPORTE.md. Pendiente menor: la espera de 1 s de `contrasteEnOscuro` podría pasarse a `.finish()` de las `CSSTransition`.
