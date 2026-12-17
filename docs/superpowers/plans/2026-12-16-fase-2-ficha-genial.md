# Fase 2 adelantada: la ficha genial — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que la ficha pública, la tarjeta y el inicio se vean como la maqueta aprobada, usando todos los campos del esquema, y que se pueda ver con fichas de muestra completas antes de que exista el formulario.

**Architecture:** Las páginas pasan a recibir la ficha entera (`Socio.ficha`) además de la vista corta. La ficha se arma con componentes por bloque en `src/components/ficha/`, cada uno ausente si no tiene datos. La lógica (abierto ahora, cobertura, mensaje del pedido, textos de las opciones) vive en funciones puras con pruebas; dos islas chicas la usan en el navegador. Cuatro fichas de muestra inventadas, marcadas como tales, salen solo en builds que no son de producción.

**Tech Stack:** Astro 7, Tailwind 4 con tokens, `astro/zod`, vitest, biome. Node 22 (`export PATH=$HOME/.nvm/versions/node/v22.24.0/bin:$PATH`).

**Spec:** `docs/superpowers/specs/2026-12-16-alta-de-pymes-design.md`, sección 3 (bloques A a F). Maqueta: `design-audit/maquetas/ficha.html`. Decisión del dueño (16/12/2026): adelantar la fase 2 antes de la 1 (D-014, se registra en la Task 10).

**Rama:** `ficha-genial`, creada desde `alta-de-pymes`. Commits por tarea con el trailer de la sesión. Sin push, merge ni deploy.

## Global Constraints

- Español de Paraguay con voseo en textos, comentarios, commits y nombres.
- Colores solo por tokens (`pnpm lint:tokens`); texto mínimo 12 px; contraste AA; controles de 44 px; radios de 4 a 8 px; Manrope.
- Sin pasteles, degradés, emojis ni tarjetas con borde izquierdo de color. El rojo `marca` solo en el logo del sitio y el sello de socia.
- Campo vacío = bloque, fila o botón que no existe. Nunca "—", "Sin datos", "No disponible" ni texto genérico.
- Ningún dato de `campos-privados.json` en las páginas, el índice ni la analítica.
- JS solo en islas chicas de `src/islands/`. La ficha se lee entera sin JS; las islas solo suman (abierto ahora, llega a tu ciudad, armar el pedido).
- Mobile-first: cada pantalla se mira a 360 px.
- La cadena `pnpm lint && pnpm lint:tokens && pnpm check && pnpm test && pnpm build && pnpm validate:build` termina en 0 al cerrar cada tarea.
- Las 200 fichas actuales (sin logo ni casi datos) se siguen viendo bien: con las iniciales de hoy y sin bloques vacíos.

## Review Focus

1. Ficha con un solo dato opcional (solo precios, solo horarios de un día): cada bloque aparece solo con lo que tiene; ningún título de sección sin contenido. Prueba: Task 7 y 8 (fixture mínimo en `tests/ficha-bloques.test.ts`).
2. Horario que cruza la medianoche o día sin horario: "abierto ahora" no miente; si no puede decidir, no muestra nada. Prueba: Task 4.
3. Ficha de muestra en un build de producción: nunca se publica. Prueba: Task 3.
4. Producto o precio con comillas, `&` o saltos de línea en el mensaje de WhatsApp: el link sigue bien codificado. Prueba: Task 4.
5. Pyme sin WhatsApp (solo fijo): no aparece "Armá tu pedido" ni la barra de WhatsApp; sí "Llamar". Prueba: Task 6.

---

### Task 1: Imágenes de muestra en el esquema

**Files:**
- Modify: `src/lib/ficha/esquema.ts`
- Test: `tests/ficha-esquema.test.ts`

**Interfaces:**
- Produces: `imagenSchema` (exportado): acepta lo que acepta `urlSchema` o una ruta local `^/muestra/[a-z0-9-]+\.(svg|png|webp)$`. Se usa en `logo`, `portada`, `fotos[].url` y `detras.foto`. `solicitudSchema` rechaza las rutas locales con el mensaje `'Subí la imagen de nuevo.'` en el path del campo.

- [ ] **Step 1: Pruebas que fallan**
  - `fichaSchema` acepta `logo: '/muestra/dona-rosa-logo.svg'`.
  - `fichaSchema` rechaza `logo: '/otra/x.svg'` y `logo: '/muestra/../x.svg'`.
  - `solicitudSchema` con `logo: '/muestra/dona-rosa-logo.svg'` da un issue en `['logo']` con `'Subí la imagen de nuevo.'`; igual para `fotos.0.url`.
  - `web: '/muestra/x.svg'` sigue rechazado (solo imágenes).
- [ ] **Step 2:** `pnpm vitest run tests/ficha-esquema.test.ts` → FAIL.
- [ ] **Step 3:** Implementar `imagenSchema` y el refine de `solicitudSchema`.
- [ ] **Step 4:** La misma prueba → PASS; cadena completa en verde.
- [ ] **Step 5:** Commit `"Esquema: imágenes locales de muestra, que el formulario no acepta"`.

### Task 2: La vista lleva la ficha entera

**Files:**
- Modify: `src/lib/ficha/vista.ts`, `src/content.config.ts` (solo si hace falta para el schema)
- Test: `tests/fichas-ejemplo.test.ts`

**Interfaces:**
- Consumes: `fichaSchema`, `FichaGuardada` de `esquema.ts`.
- Produces: `socioSchema` suma `ficha: fichaSchema` (los `datos` tal cual), `verificada: z.boolean()` y `muestra: z.boolean()`. `aVista(f, anio, { muestra = false } = {})`. `logo`, `foto` y `fotos` pasan a `imagenSchema`. Los demás campos de `Socio` quedan iguales (los usan el buscador, la tarjeta, `schema.ts`, `compartir.ts` y las portadas).

- [ ] **Step 1: Pruebas que fallan**: `aVista(...).ficha` es igual a `f.datos`; `verificada` copia `f.verificada`; `muestra` es `false` por defecto y `true` con la opción; `socioSchema.parse(aVista(...))` pasa para las 200 fichas de ejemplo.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implementar. Actualizar el comentario de cabecera de `vista.ts`.
- [ ] **Step 4:** PASS; cadena completa.
- [ ] **Step 5:** Commit `"La vista lleva la ficha entera, verificada y muestra"`.

### Task 3: Cuatro fichas de muestra, nunca en producción

**Files:**
- Create: `src/data/fichas-muestra.json`, `public/muestra/*.svg`
- Modify: `src/lib/ficha/cargar.ts`, `src/content.config.ts`, `src/layouts/Base.astro` (prop `noindex`), `src/pages/[slug]/index.astro` (aviso), `astro.config.*` (sitemap: excluir muestras), `scripts/validate-build.mjs`
- Test: `tests/ficha-cargar.test.ts`, `tests/fichas-muestra.test.ts`

**Interfaces:**
- Produces: `cargarFichas({ ..., conMuestra })` devuelve `{ fichas, fuente, muestras: FichaGuardada[] }`; `conMuestra` por defecto `!EN_PRODUCCION`. Las muestras solo se cargan cuando la fuente es `'ejemplo'` y `conMuestra` es true. El loader llama `aVista(f, anio, { muestra: true })` para ellas.

Las cuatro pymes son inventadas y lo dicen. Slugs con prefijo `muestra-`:
- `muestra-panificados-dona-rosa`: la de la maqueta, con todos los bloques (copiar textos y precios de `design-audit/maquetas/ficha.html`).
- `muestra-estudio-contable-benitez`: servicio para empresas, con cita, todo el país, factura, sin fotos de trabajos.
- `muestra-metalurgica-san-roque`: le vende a empresas y mayoristas, pedido mínimo, capacidad 6 a 20, lo que busca.
- `muestra-confecciones-mburucuya`: ropa, local a la calle, horarios cortados (mañana y tarde), envíos por encomienda.

Cada una con `socia` y `verificada` variando (no todas socias). Logos y fotos: SVG planos en `public/muestra/`, dibujados como las ilustraciones de la maqueta, usando solo colores que existen en `src/styles/colores.ts`. Ningún teléfono real: WhatsApp `0981 000 001` a `0981 000 004`.

En la ficha de una muestra: aviso arriba del todo, dentro de una caja con borde, `"Ficha de muestra: este negocio no existe. Así se ve una ficha completa."`; `<meta name="robots" content="noindex">`; fuera del sitemap y de `slugs.json`. Las muestras sí aparecen en el buscador y en los rubros (para ver la tarjeta nueva).

- [ ] **Step 1: Pruebas que fallan**
  - Las 4 fichas de `fichas-muestra.json` pasan `fichaGuardadaSchema` y `solicitudSchema` salvo el error de imagen local (es lo esperado).
  - `cargarFichas({ conMuestra: true, sinConfig })` trae 4 muestras; con `conMuestra: false`, cero; con D1 configurado (fetch simulado), cero aunque `conMuestra` sea true.
  - Ningún slug de muestra choca con los 200 de ejemplo.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implementar. `validate:build`: si una página tiene `data-muestra`, tiene que tener `noindex`; si el build es de producción (`build-info.json` con `produccion: true`) no puede haber `data-muestra` en ningún HTML. `build-info.json` suma `produccion` y `muestras` (cantidad).
- [ ] **Step 4:** PASS; cadena completa; `dist/muestra-panificados-dona-rosa/index.html` existe con el aviso y `noindex`.
- [ ] **Step 5:** Commit `"Cuatro fichas de muestra completas, fuera de producción"`.

### Task 4: Lógica de la ficha en funciones puras

**Files:**
- Create: `src/lib/ficha/horario.ts`, `src/lib/ficha/pedido.ts`, `src/lib/ficha/cobertura.ts`, `src/lib/ficha/textos.ts`, `src/data/ciudades.ts`
- Test: `tests/ficha-horario.test.ts`, `tests/ficha-pedido.test.ts`, `tests/ficha-cobertura.test.ts`

Nada de estos archivos importa de Node: los usan las islas.

**Interfaces:**
- `estadoAhora(horarios: Horarios | undefined, ahora: Date): { abierto: boolean; texto: string } | undefined` en hora de `America/Asuncion` (con `Intl.DateTimeFormat`). Textos exactos:
  - `'Abierto · cierra a las 19:00'`
  - `'Cerrado · abre hoy a las 15:00'`
  - `'Cerrado · abre mañana a las 6:00'`
  - `'Cerrado · abre el lunes a las 7:30'`
  - `undefined` si no hay horarios. Una franja que cierra antes de abrir (18:00 a 02:00) cuenta hasta la medianoche y sigue a la madrugada del día siguiente.
- `filasHorario(horarios): { dia: string; texto: string }[]`: siete filas de lunes a domingo; `'Cerrado'` el día sin franjas; `'8:00 a 12:00 y 15:00 a 19:00'` con dos franjas.
- `mensajePedido(items: string[]): string`: sin items `'Hola, te encontré en Elegí Pyme. Quiero consultar por sus productos.'`; con items `'Hola, te encontré en Elegí Pyme. Quiero consultar por:\n- Torta de cumpleaños\n- Bocaditos para eventos, ciento'`.
- `linkWhatsApp(numero: string, mensaje: string): string` → `https://wa.me/<numero>?text=<encodeURIComponent(mensaje)>`. Si ya existe una función así en `src/lib/presentacion.ts`, reusarla y no duplicar.
- `llegaA(cobertura: Cobertura, ciudadPyme: string | undefined, ciudad: string): boolean`. `'ciudad'`: igual a la ciudad de la pyme; `'ciudades'`: está en la lista; `'central'`: está en `CIUDADES_CENTRAL` (incluye Asunción); `'pais'`: siempre. Compara sin tildes ni mayúsculas.
- `textoCobertura(cobertura, ciudadPyme): string`: `'Solo en Luque'`, `'Luque, San Lorenzo y Capiatá'`, `'Asunción y todo Central'`, `'Todo el país'`.
- `src/data/ciudades.ts`: `CIUDADES` (las de Central, Asunción y las capitales de departamento, para el selector) y `CIUDADES_CENTRAL`.
- `textos.ts`: etiquetas de cada opción de los enums de `fichaSchema` (`vendeA`, `atencion`, `envio`, `pagos`, `capacidad`), por ejemplo `empresas: 'Empresas'`, `cita: 'Con cita'`, `encomienda: 'Por encomienda'`, `qr: 'Pago con QR'`, `'6-20': 'De 6 a 20 personas'`. Un `Record` por enum, así `pnpm check` avisa si falta una.

- [ ] **Step 1:** Pruebas que fallan, con los textos exactos de arriba; fechas fijas con `new Date('2026-12-16T13:00:00-03:00')`; un caso de medianoche; un mensaje con `"`, `&` y salto de línea que vuelve igual con `decodeURIComponent`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** PASS; cadena completa.
- [ ] **Step 5:** Commit `"Abierto ahora, cobertura y mensaje del pedido, con pruebas"`.

### Task 5: Cabecera de la ficha (bloque A) y barra de WhatsApp

**Files:**
- Create: `src/components/ficha/Cabecera.astro`, `src/components/ficha/Marcas.astro`, `src/components/ficha/BarraWhatsApp.astro`
- Modify: `src/pages/[slug]/index.astro`, `src/components/Avatar.astro` (si hace falta para mostrar el logo real)

Como la maqueta: portada (foto o la de Satori de hoy) con el logo cuadrado encima; volanta con el rubro (link al rubro); `h1`; la frase; marcas (`Sello` si `socia`, pastilla neutra `Verificada` si `verificada`); fila `Desde 2009` y `Luque, Central` (o barrio, ciudad). Debajo, el botón grande de WhatsApp y la fila Llamar / Cómo llegar / Guardar contacto de hoy. Sin logo: las iniciales de hoy (las 200 fichas viejas). En celular, una barra fija abajo con "Escribile por WhatsApp" que aparece cuando el botón grande sale de pantalla (CSS `position: sticky` al final del `main` o una isla de 10 líneas con IntersectionObserver); solo si hay WhatsApp.

- [ ] **Step 1:** Implementar los componentes y armarlos en la página, sacando el código viejo de la cabecera.
- [ ] **Step 2:** Cadena completa en verde.
- [ ] **Step 3:** Mirada a 360 px de `/muestra-panificados-dona-rosa` y `/a-y-l-novedades` (captura con el Chromium de Playwright; ver nota de capturas al final).
- [ ] **Step 4:** Commit `"Ficha: cabecera nueva con logo, frase y marcas"`.

### Task 6: "Ahora mismo" y "Armá tu pedido"

**Files:**
- Create: `src/components/ficha/AhoraMismo.astro`, `src/components/ficha/ArmaTuPedido.astro`, `src/islands/ahora.ts`, `src/islands/pedido.ts`
- Modify: `src/pages/[slug]/index.astro`
- Test: `tests/ficha-bloques.test.ts` (render con `experimental_AstroContainer`)

**Ahora mismo** (solo si hay `horarios` o `cobertura`): caja de estado que la isla `ahora.ts` llena con `estadoAhora` (sin JS no se muestra la caja: lleva `hidden` y la isla la muestra); caja "Hace envíos a tu ciudad" con un `select` de `CIUDADES` y la respuesta de `llegaA`, más el texto fijo de `textoCobertura` visible sin JS.

**Armá tu pedido** (solo si hay `precios` y WhatsApp): una casilla por precio con `'desde Gs. 18.000'` (formato con punto de miles), el mensaje armado en vivo con `mensajePedido` y el botón de WhatsApp con `linkWhatsApp`. Sin JS, el botón abre WhatsApp con el mensaje sin items.

- [ ] **Step 1: Pruebas que fallan** (container): sin horarios ni cobertura no hay `aria-labelledby="t-ahora"`; sin WhatsApp no hay `t-pedido` aunque haya precios; con precios y WhatsApp hay 1 casilla por precio y el texto `Gs. 18.000`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** PASS; cadena completa; mirada a 360 px.
- [ ] **Step 5:** Commit `"Ficha: ahora mismo y armá tu pedido"`.

### Task 7: Qué ofrece, trabajos y pyme a pyme

**Files:**
- Create: `src/components/ficha/QueOfrece.astro`, `src/components/ficha/Trabajos.astro`, `src/components/ficha/PymeAPyme.astro`
- Modify: `src/pages/[slug]/index.astro`
- Test: `tests/ficha-bloques.test.ts`

**Qué ofrece**: descripción; productos como chips; "Lo que más nos piden"; link al catálogo. **Trabajos**: grilla de 2 columnas en celular con `figure` y pie; `loading="lazy"`, `width`/`height` puestos. **Pyme a pyme** (título `'{nombre corto} vende y también compra'` solo si hay `busca`; si no, `'Para empresas'`): le vende a, factura legal (solo si `true`: `'Emite factura legal'`), pedido mínimo, capacidad, y la lista "Lo que busca". Sin la parte "Pymes que venden lo que busca" (es de la fase 4).

- [ ] **Step 1: Pruebas que fallan**: ficha con solo `productos` → hay `t-ofrece` y no hay `t-trabajos` ni `t-p2p`; `factura: false` no imprime nada sobre factura; `busca` vacío no imprime "Lo que busca".
- [ ] **Step 2–4:** FAIL, implementar, PASS + cadena + 360 px.
- [ ] **Step 5:** Commit `"Ficha: qué ofrece, trabajos y pyme a pyme"`.

### Task 8: Cómo comprar, horarios y dónde, confianza

**Files:**
- Create: `src/components/ficha/ComoComprar.astro`, `src/components/ficha/HorariosYDonde.astro`, `src/components/ficha/Confianza.astro`
- Modify: `src/pages/[slug]/index.astro` (el bloque "Contacto" de hoy se reparte acá; "Pasá el dato" queda igual al final)
- Test: `tests/ficha-bloques.test.ts`

**Cómo comprar**: cómo atendés, envío, medios de pago, "Cómo pedir" en pasos numerados, tiempo de entrega. **Horarios y dónde**: tabla con `filasHorario` (el día de hoy resaltado por la isla `ahora.ts`, sin color nuevo: negrita), dirección y referencia, link "Cómo llegar", teléfono fijo, email, web y redes. **Confianza**: "Quién está detrás" (nombre y foto), preguntas frecuentes con `<details>`, certificaciones.

- [ ] **Step 1: Pruebas que fallan**: ficha con solo `horarios` de lunes → la tabla tiene 7 filas y 6 dicen "Cerrado"; sin `preguntas` ni `detras` ni `certificaciones` no hay `t-confianza`; la ficha `a-y-l-novedades` renderiza sin ningún `h2` seguido directamente de otro `h2`.
- [ ] **Step 2–4:** FAIL, implementar, PASS + cadena + 360 px.
- [ ] **Step 5:** Commit `"Ficha: cómo comprar, horarios y dónde, confianza"`.

### Task 9: Tarjeta nueva e inicio

**Files:**
- Modify: `src/components/TarjetaSocio.astro`, `src/components/Avatar.astro`, `src/pages/index.astro`, `src/islands/tarjeta-html.ts` y `src/islands/socios-azar.ts` (si arman la tarjeta en el navegador, que quede igual a la de Astro), `src/lib/busqueda/campos.ts` (si la tarjeta del buscador necesita `logo` y marcas)

**Tarjeta**: logo real si hay (si no, iniciales); nombre; frase (o la especialidad de hoy); rubro y ciudad; sello chico de socia si `socia`; WhatsApp y "Ver ficha" como hoy. **Inicio**: título `'Las pymes de Paraguay, comprándose entre ellas.'` y bajada `'Encontrá quién lo hace, mirá qué ofrece y escribile directo por WhatsApp. Sin intermediarios.'`; el resto de la página queda (buscador, rubros, "Pymes que capaz no conocías"). En "Pymes que capaz no conocías", las fichas con `fichaCompleta` pesan más, como hoy; las muestras entran solo fuera de producción (ya lo garantiza la Task 3).

- [ ] **Step 1:** Implementar; la tarjeta del navegador y la de Astro dan el mismo HTML para una muestra (prueba en `tests/` si ya hay una que las compara; si no, agregarla).
- [ ] **Step 2:** Cadena completa; capturas a 360 px y 1366 px de `/`, `/buscar?q=pan` y `/rubro/alimentos`.
- [ ] **Step 3:** Commit `"Tarjeta con logo y frase; inicio pyme a pyme"`.

### Task 10: Datos para Google, controles y cierre

**Files:**
- Modify: `src/lib/schema.ts`, `scripts/validate-build.mjs`, `ROADMAP.md`, `docs/decisiones.md`, `CLAUDE.md` (sección "Dónde está cada cosa": `src/components/ficha/`, las islas nuevas, `fichas-muestra.json`)
- Test: `tests/schema.test.ts` (o el que ya prueba `datosEstructurados`)

JSON-LD `LocalBusiness`: `openingHoursSpecification` desde los horarios, `paymentAccepted` con los textos de `textos.ts`, `areaServed` desde la cobertura, `foundingDate` desde `desde`, `image` con el logo si es https. `validate:build` suma: ninguna sección `section[aria-labelledby]` sin contenido después del título.

`docs/decisiones.md`: **D-014** (16/12/2026) "Se adelanta la fase 2 (la ficha genial) antes del formulario, con cuatro fichas de muestra inventadas que nunca salen en producción. Por qué: el dueño quiere ver y mostrar la cara del sitio antes; las 200 fichas actuales tienen muy pocos datos para lucirlo." ROADMAP: mover la fase 2 antes de la 1, marcar EP-030 a EP-033, EP-035 y EP-038; dejar EP-034 parcial (sin el cruce con otras pymes), EP-036 y EP-037 abiertos.

- [ ] **Step 1:** Pruebas que fallan del JSON-LD (una muestra con horarios de lunes 8:00 a 12:00 da una entrada `Monday` con `opens: '08:00'`).
- [ ] **Step 2–4:** FAIL, implementar, PASS + cadena completa.
- [ ] **Step 5:** Commit `"JSON-LD ampliado, control de secciones vacías y roadmap (EP-030..033, 035, 038)"`.

---

**Nota de capturas.** El Chromium de Playwright de esta máquina necesita `libasound.so.2`, que no está instalada. Se saca con `apt-get download libasound2t64` y `dpkg -x` a una carpeta temporal, y se corre `chrome-headless-shell --no-sandbox --hide-scrollbars --window-size=360,2400 --screenshot=… http://localhost:4329/<slug>` con `LD_LIBRARY_PATH` apuntando ahí, contra `pnpm exec astro preview --port 4329`. Las URLs no llevan barra final.
