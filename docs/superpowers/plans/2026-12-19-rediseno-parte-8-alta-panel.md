# Plan · Rediseño parte 8 · Alta y panel con el estilo nuevo

Spec: `docs/superpowers/specs/2026-12-19-rediseno-parte-8-alta-panel-design.md`.

Reglas para todas las tareas: es solo visual. No cambies textos, `id`, `data-*`, `name`, `for`, `aria-*` ni `tabindex` que existan (los usan `e2e/alta.e2e.ts`, `e2e/panel.e2e.ts`, `tests/panel-vista.test.ts` y el bloque "formulario" de `scripts/validate-build.mjs`). Conservá la clase `error`. **No toques el `fieldset` de factura del paso 5** (`data-factura`, `error-factura`): es de la parte 5, que corre en paralelo. Nada privado en el HTML. Leé `cargar.astro` (738 líneas) por partes con `sed -n`/`grep -n`. Al terminar cada tarea: `pnpm lint && pnpm check && pnpm test`, y un commit en español.

## Tareas

- [x] **T1 Piezas de CSS y opciones.** En `src/styles/global.css` (capa `components`) agregá `.opcion`, `.zona-archivo`, `.marco-vista`, `.barra-avance` y `.tile-rubro[aria-pressed="true"]` como dice la spec (§1), con el movimiento dentro de `prefers-reduced-motion: no-preference`. Después reemplazá:
  - en `src/pages/sumate/cargar.astro`, cada `label` con `tarjeta flex min-h-11 items-center gap-3 px-3 py-2 font-semibold` por `opcion px-3 py-2` (vende a, atención, cobertura, envío, pagos), **menos los dos de factura**; las filas de días del horario (`data-dia`) quedan en `tarjeta`, solo su `label` de "abre" toma `accent-color` vía `.opcion` si entra sin romper el diseño (si no, dejalo);
  - la constante `zona` por `zona-archivo` (mantené las clases de layout que no estén en la pieza nueva);
  - los tres marcos de vista previa (`aside` sticky, `data-vista-revision`, `dialog`) por `marco-vista` (el `aside` conserva `sticky top-4 max-h-[…] overflow-y-auto`; el `dialog` suma radio `xl` y `--shadow-flotante`);
  - en `src/islands/formulario/privados.ts`, `OPCION` pasa a `'opcion px-3 py-2'`.
  Verificá: `pnpm build && pnpm validate:build` y `grep -c "tarjeta flex min-h-11" src/pages/sumate/cargar.astro` da 2 (los de factura).

- [x] **T2 Portada, avance, pasos en tarjeta y final.** Archivos: `src/components/Encabezado.astro`, `src/pages/sumate/cargar.astro`, `src/islands/formulario/index.ts`.
  - `Encabezado`: prop opcional `enfocable?: boolean` que pone `tabindex="-1"` en el título. No cambia nada para quien no lo usa.
  - Fondo `bg-gris` en el contenedor de la página; cada `section[data-paso]` (0 a 6 y "fin") suma `tarjeta p-5 sm:p-8`.
  - Paso 0: el `h1#t-paso-0` pasa a `Encabezado` (`nivel="h1"`, `id="t-paso-0"`, `enfocable`, `titulo="Cargá tu pyme."`, `fuerte="Es gratis."`, `filete`, `bajada` con el texto actual); "Te lleva unos 10 minutos" en `.volanta`; emoji con `aria-hidden="true"` al lado de cada fila de `TENER_A_MANO` (🖼️ 💬 🪪 📷 🕘, agregalos como tercer elemento del arreglo).
  - Avance: dentro de `data-progreso`, abajo del texto, `<div class="barra-avance mt-2" aria-hidden="true"><span data-progreso-barra></span></div>`. En `index.ts`, junto a donde se escribe `progresoTexto` (línea ~163), `barra?.style.setProperty('--avance', String(n / 6))`.
  - Final: `h2#t-paso-fin` pasa a `Encabezado` (`id="t-paso-fin"`, `enfocable`, `titulo="Recibimos"`, `fuerte="tu ficha"`: el nombre accesible sigue siendo "Recibimos tu ficha"); 🎉 con `aria-hidden` delante de `data-fin-aviso` (sin tocar el texto del `p`, que lo cambia la isla); el link en `.marco-vista` con `font-display`; "Qué pasa ahora" como tres filas con círculo `.numero-paso` (copiá el patrón `paso-circulo` de `src/pages/index.astro`), mismos textos.
  Verificá: `pnpm build && pnpm validate:build` y `pnpm test:e2e` (el e2e enfoca y navega los pasos).

- [x] **T3 Controles de los pasos 1 a 5.** Archivos: `src/pages/sumate/cargar.astro`, `src/islands/formulario/controles.ts`, `src/islands/formulario/index.ts`, `src/islands/formulario/fotos.ts`.
  - Botones de rubro (paso 1): suman `tile-rubro`, `rounded-lg` en vez de `rounded-md` y `shadow-tarjeta`.
  - Etiquetas cargadas: en `controles.ts` exportá `CLASE_ETIQUETA = 'flex items-center rounded-full bg-accion-claro pl-3 font-semibold text-accion'` y `CLASE_QUITAR` (la del botón de quitar, que sigue `min-h-11 min-w-11`); `index.ts` (líneas ~364 y ~369) las importa en vez de repetir el texto.
  - Zonas de logo y fotos: 📷 con `aria-hidden` delante de "Tocá acá para elegir tu logo" y "Elegir fotos" (en un `span` aparte, para no cambiar el texto del `span` existente).
  - `fotos.ts`: miniatura `rounded-md`.
  - `details` opcionales (rubros de más, lo que buscás, precios, logo, redes): el `summary` suma `text-accion`. **No toques el `fieldset` de factura.**
  Verificá: `pnpm test` (incluye `tests/formulario-*.test.ts`), `pnpm build && pnpm validate:build`, `pnpm test:e2e`.

- [x] **T4 `/sumate`.** Archivo: `src/pages/sumate.astro`. En las cuatro tarjetas de "Lo que te llevás", un círculo de 44 px `bg-accion-claro` con un emoji (`aria-hidden`: 🔗, 💬, 🖨️, 🔎) a la izquierda del título; "Cómo sumarte" pasa a una sección propia con fondo `beige` (envolvé en `<section class="bg-beige">` con su `contenedor seccion`). Textos, links, `data-evento` y el `TODO` del plazo, iguales. Verificá a 360 px que no haya scroll horizontal.

- [x] **T5 `/admin`.** Archivos: `src/pages/admin/index.astro`, `src/lib/alta/panel/vista-panel.ts`.
  - Fondo `bg-gris` en el contenedor; el `h1` pasa a `Encabezado` (`nivel="h1"`, `tamano="h2"`, `titulo="Panel"`).
  - Revisión: el marco "Así queda la ficha" a `.marco-vista`; los bloques Chequeos, Datos de quien la cargó, Qué hacés e Historia, cada uno en `tarjeta p-5`; el `label` de Verificada a `opcion px-3 py-2`.
  - `filaHtml`: botón `tarjeta … p-4`, nombre con `font-display text-lg`, y la línea de marcas en `text-accion` cuando hay alertas (si no, como está). El texto unido no cambia: `tests/panel-vista.test.ts` queda igual y en verde.
  - Sin emojis, degradés ni animaciones (D-nueva A). El HTML sigue sin datos: nada de fichas ni privados en la página.
  Verificá: `pnpm test`, `pnpm build && pnpm validate:build`, `pnpm test:e2e`.

- [x] **T6 Verificación y cierre.**
  - Cadena `pnpm lint && pnpm check && pnpm test && pnpm build && pnpm validate:build` y `pnpm test:e2e` (salidas con `tail`).
  - Capturas a 390 y 1440 (pliegue) en `ux-audit/capturas/despues-parte-8/`: `/sumate`, `/sumate/cargar` portada, `/sumate/cargar` paso 1 con un rubro elegido y `/admin` (cáscara). Serví `dist/` en local (`python3 -m http.server` en un puerto libre) y sacá las capturas con el Chromium de Playwright, como en las partes anteriores.
  - Copiá D-nueva A a `docs/decisiones.md` con el **próximo número libre** (otras partes de hoy usan D-044 y siguientes; mirá el último antes de escribir) bajo "2026-12-19 · Alta y panel".
  - `ROADMAP.md`: parte 8 hecha. `REPORTE.md`: qué se hizo, que factura quedó para la parte 5 (que debe usar `.opcion`) y la decisión nueva.
  - Marcá las tareas acá y anotá el avance.

## Avance

- 19/12: T1 a T5 hechas (f88226c, 2c71d0c, 9db45ae, a2f85e8, 7449a22) y arreglos de la revisión (2843eec).
- 19/12: la grilla de rubros pasó de `gap-2` a `gap-4` para que el foco del rubro elegido no pise al de al lado (5d66467).
- 19/12: T6 cerrada. Cadena y e2e en verde, capturas en `ux-audit/capturas/despues-parte-8/`, D-048 en `docs/decisiones.md`, ROADMAP y REPORTE al día. Factura queda para la parte 5, con `.opcion`.
