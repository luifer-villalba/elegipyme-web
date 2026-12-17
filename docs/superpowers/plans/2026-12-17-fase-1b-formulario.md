# Fase 1B: formulario `/sumate/cargar` (EP-010 a EP-013)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Una pyme carga su ficha en `/sumate/cargar`, en 6 pasos, con la ficha armándose al lado, el taller de logo, fotos, borrador en el navegador, y la manda a `POST /api/solicitudes` (fase 1A).

**Architecture:** La lógica pura (estado del borrador, validación por paso, correcciones, partes de la ficha, recorte, envío, vista previa) vive en `src/lib/alta/formulario/` y se prueba con vitest. La isla `src/islands/formulario/` solo pega eso al DOM, al canvas, a localStorage/IndexedDB y a Turnstile. La página Astro trae el marcado de los pasos públicos; los campos privados los dibuja la isla, porque `validate:build` frena si una clave privada aparece en `dist/`.

**Tech Stack:** Astro 7 estático, TypeScript, Zod 4 (`astro/zod`, el mismo esquema que la Function), Tailwind 4 con tokens, vitest, Playwright (solo capturas a 360 px en esta fase; el E2E es EP-020).

**Spec:** `docs/superpowers/specs/2026-12-16-alta-de-pymes-design.md` (§3 la ficha, §4 el formulario, §7 errores). Maqueta: `design-audit/maquetas/cargar.html` (textos, orden de campos, botones).

**Rama:** `fase-1b-formulario`, desde `fase-1a-solicitudes` (la 1B usa la Function de la 1A; ninguna de las dos está en main).

## Global Constraints

- Voseo en todo: textos, comentarios, nombres de funciones y variables, commits.
- Colores solo por tokens; texto ≥ 12 px; contraste AA; controles ≥ 44 px; radios 4 a 8 px; Manrope; mobile-first a 360 px.
- Formulario (spec §4): campos y etiquetas de 18 px, botones principales de 56 px, etiqueta siempre arriba y un ejemplo real debajo, máx. 5 campos a la vista, una columna.
- Validación al salir del campo; el mensaje dice qué hacer. "Seguir" con faltantes lleva al primero y lo nombra. El color nunca es la única señal (el error lleva texto y `aria-invalid`).
- "Volver" nunca borra nada.
- Nada de relleno: sin dato, sin fila; nunca "—", "Sin datos", "undefined".
- Palabras prohibidas: soluciones, calidad, innovación, pasión, a tu medida, líderes, comprometidos, verificado, garantizado, "lo más buscado".
- Claims solo de `docs/claims.md`. No se promete plazo de revisión (D-010).
- Ninguna clave de `src/lib/ficha/campos-privados.json` en el HTML compilado (ni como `name=`, ni `data-x=`, ni `"clave"`).
- El navegador no importa `src/config.ts` (lee `process.env`). Lo que la isla necesita llega por `data-*` desde la página.
- Imágenes: el servidor acepta JPG, PNG o WebP de hasta 10 MB cada una y 40 MB en total (`MAX_BYTES_PEDIDO`); el tipo del archivo tiene que coincidir con sus bytes.
- Turnstile invisible, cargado recién al tocar "Enviar"; el token va en el encabezado `cf-turnstile-response` (`ENCABEZADO_TURNSTILE` de `recibir.ts`).
- La página lleva `noindex` y no entra al sitemap.

## Rulings (decisiones de esta fase; quedan en `docs/decisiones.md` como propuestas al dueño)

1. **"Seguir después" con link privado se posterga.** Pide guardar borradores en el servidor (tabla nueva, endpoint, vencimiento). En la 1B el borrador vive solo en el navegador. Si el dueño lo quiere, va en una fase aparte. Costo si está mal: una tarea más después, sin rehacer nada.
2. **Mapa, portada, foto de quién está detrás, preguntas frecuentes, certificaciones, catálogo, capacidad, pedido mínimo y tiempo de entrega no se piden en la 1B.** El spec no los pone en los pasos (§4) o la Function los descarta (portada, `detras.foto`). La dirección va como texto.
3. **La vista previa la arma el navegador** (`vista-previa.ts`) con las mismas clases de la ficha publicada, no con los componentes Astro (que corren solo en el build). Incluye la tarjeta del buscador con `tarjetaHtml` de `src/islands/tarjeta-html.ts`.
4. **HEIC:** se intenta con `createImageBitmap`. Si el navegador no puede, mensaje: "No pudimos abrir esta foto. Sacale una captura de pantalla y subí la captura."
5. **Botón "¿Te trabaste? Escribinos por WhatsApp"** sale solo si está `PUBLIC_WHATSAPP_AYUDA` (número del gremio, lo pone el dueño). Sin número, no hay botón.
6. **`/sumate` enlaza al formulario solo si está `PUBLIC_TURNSTILE_SITE_KEY`.** Sin esa clave sigue el botón actual (`SIGNUP_FORM_URL`). La página `/sumate/cargar` se compila igual, con `noindex`, para probarla en pages.dev.
7. **Logo de salida:** cuadrado de 800 × 800 en WebP (o PNG si el navegador no hace WebP). Nitidez según el lado del recorte en la imagen original: ≥ 400 px "bien", 200 a 399 "se puede ver borroso" con "Seguir igual", < 200 no deja seguir (`LOGO_MINIMO` de la 1A es 200).
8. **Fotos de salida:** lado mayor 1600 px, calidad 0,82, mismo formato que el logo.

## Review Focus

1. **Recargar o volver a mitad del formulario**: la persona encuentra todo donde lo dejó, logo y fotos incluidos (IndexedDB), y "Volver" no borra. → Task 4 y Task 9.
2. **Celulares escritos de mil maneras** ("0981-123-456", "+595 981 123456", "981123456"): se aceptan y se muestran como "+595 981 123 456"; un fijo en el campo de WhatsApp da un mensaje claro. → Task 2.
3. **Fotos grandes del celular** (12 MP, 8 MB) o HEIC en una compu Windows: se achican antes de subir; si no se pueden abrir, mensaje y no se rompe el resto. → Task 8.
4. **Doble toque en "Enviar"**: un solo envío; el botón queda "Enviando…" y desactivado hasta la respuesta. → Task 10.
5. **Navegador sin localStorage o IndexedDB** (modo privado, cuota llena): el formulario funciona igual, sin el sello "Guardado". → Task 4.

---

### Task 1: Estado del borrador y validación por paso

**Files:**
- Create: `src/lib/alta/formulario/borrador.ts`, `src/lib/alta/formulario/pasos.ts`
- Test: `tests/formulario-pasos.test.ts`

**Interfaces:**
- Consumes: `solicitudSchema`, `privadoSchema`, `type Ficha`, `type Privado` de `src/lib/ficha/esquema.ts`; `ErrorDeCampo` de `src/lib/alta/recibir.ts`; `leerDocumento` de Task 2 (**Task 2 se hace antes que Task 1**).
- Produces:
  - `interface Borrador { version: 1; paso: number; ficha: Partial<Ficha>; pies: string[]; privado: Partial<Privado> & { documento?: string; mismoWhatsapp?: boolean }; guardado?: string }` (`ficha` nunca trae `logo` ni `fotos`: las imágenes van aparte).
  - `borradorVacio(): Borrador`
  - `armarFicha(b: Borrador, imagenes: { logo: boolean; fotos: number }): Record<string, unknown>`: saca strings vacíos, arrays vacíos y objetos vacíos; pone `logo: 'https://subida.invalid/logo'` si hay logo y `fotos` con los pies (url de marcador), para validar igual que el servidor. Lo que se manda de verdad lo arma `envio.ts` (Task 5) sin esas URLs.
  - `armarPrivado(b: Borrador): Record<string, unknown>`: convierte `documento` en `ruc` o `cedula` (con `leerDocumento` de Task 2) y, con `mismoWhatsapp`, copia el WhatsApp de ventas.
  - `PASOS: readonly { numero: 1..6; titulo: string; seguir: string; volver: string }[]` con los textos de la maqueta ("Tu negocio" / "Seguir con lo que ofrecés", …).
  - `CAMPOS_POR_PASO: Record<1|2|3|4|5|6, string[]>`: 1 nombre, rubro, rubrosSecundarios, frase · 2 productos, descripcion, vendeA, busca, precios · 3 logo, fotos · 4 atencion, ciudad, barrio, cobertura, envio, horarios, direccion · 5 whatsapp, pagos, factura, comoPedir, desde, redes, web, emailPublico · 6 todas las claves privadas (`ruc` y `cedula` se muestran como `documento`).
  - `erroresDelPaso(paso: number, b: Borrador, imagenes: { logo: boolean; fotos: number }): ErrorDeCampo[]`: corre los dos esquemas y devuelve solo los errores cuyo primer segmento de `campo` está en ese paso, en el orden de `CAMPOS_POR_PASO`.
  - `pasoDelCampo(campo: string): number | undefined`

- [x] **Step 1: Write the failing tests** in `tests/formulario-pasos.test.ts`:
  - `borradorVacio()` → `erroresDelPaso(1, …)` trae `nombre` y `frase`, y no trae `productos`.
  - Paso 1 completo (`nombre: 'Panadería Don Luis', rubro: 'alimentos', frase: 'Pan casero para almacenes'`) → `erroresDelPaso(1)` es `[]`.
  - Paso 3 sin logo → `[{ campo: 'logo', mensaje: 'Subí el logo de tu pyme.' }]`; con `imagenes.logo = true` → `[]`.
  - `armarFicha` no deja `''`, `[]` ni `{}`: `{ barrio: '', busca: [] }` no aparece.
  - Paso 6 con `documento: '80012345-6'` → sin error de documento; `armarPrivado` trae `ruc: '80012345-6'` y no `cedula`.
  - Paso 6 con `mismoWhatsapp: true` → `armarPrivado(b).contactoWhatsapp` es el mismo objeto que `ficha.whatsapp`.
  - `pasoDelCampo('fotos.2')` → 3; `pasoDelCampo('ruc')` → 6; `pasoDelCampo('nada')` → `undefined`.
- [x] **Step 2: Run `pnpm vitest run tests/formulario-pasos.test.ts`.** Expected: FAIL, módulo no existe.
- [x] **Step 3: Implement** `borrador.ts` y `pasos.ts`.
- [x] **Step 4: Run the test again.** Expected: PASS.
- [x] **Step 5: Commit** "Formulario: borrador y validación por paso".

### Task 2: Correcciones automáticas y documento

**Files:**
- Create: `src/lib/alta/formulario/correcciones.ts`
- Test: `tests/formulario-correcciones.test.ts`

**Interfaces:**
- Consumes: `suavizarMayusculas`, `limpiarUrl`, `limpiarEmail`, `parsearTelefono` de `src/lib/ficha/limpieza.ts`.
- Produces:
  - `interface Correccion { valor: string; aviso?: string }`
  - `corregirTexto(valor: string): Correccion`: espacios repetidos y en los bordes afuera; mayúsculas sostenidas a oración con aviso `Lo pasamos a "Panadería don luis". ¿Está bien?` (el texto exacto que devuelve `suavizarMayusculas`).
  - `corregirLink(valor: string): Correccion`: agrega `https://` con aviso `Le agregamos https:// al principio.`
  - `leerWhatsapp(valor: string): { ok: true; mostrar: string; valor: Ficha['whatsapp'] } | { ok: false; mensaje: string }`: `mostrar` como `+595 981 123 456`. Un fijo → `Ese número es de línea fija. Para WhatsApp escribí un celular, como 0981 123 456.` Corto → `Al número le falta un dígito. Tiene que ser como 0981 123 456.`
  - `leerDocumento(valor: string): { ruc: string } | { cedula: string } | { error: string }`: `1.234.567` → `{ cedula: '1234567' }`; `80012345-6` → `{ ruc: '80012345-6' }`; otro → `{ error: 'Escribí el RUC con el guion (80012345-6) o la cédula solo con números.' }`.

- [x] **Step 1: Write the failing tests**: `corregirTexto('PANADERIA  DON LUIS ')` trae `aviso`; `corregirTexto('Panadería Don Luis')` no trae `aviso`; `corregirLink('mipagina.com.py')` → `https://mipagina.com.py` con aviso; `leerWhatsapp` con `'0981-123-456'`, `'+595 981 123456'` y `'981123456'` → `mostrar: '+595 981 123 456'`; `leerWhatsapp('021 123 456')` → el mensaje de fijo; `leerWhatsapp('0981 12345')` → el mensaje de dígito; los cuatro casos de `leerDocumento`.
- [x] **Step 2: Run** `pnpm vitest run tests/formulario-correcciones.test.ts`. Expected: FAIL.
- [x] **Step 3: Implement**, reusando `limpieza.ts` (no repetir reglas de teléfono).
- [x] **Step 4: Run.** Expected: PASS.
- [x] **Step 5: Commit** "Formulario: correcciones automáticas, WhatsApp y documento".

### Task 3: Partes de la ficha y sugerencias

**Files:**
- Create: `src/lib/alta/formulario/partes.ts`
- Test: `tests/formulario-partes.test.ts`

**Interfaces:**
- Produces:
  - `PARTES = ['Identidad', 'Qué ofrecés', 'Fotos', 'Pyme a pyme', 'Dónde y cuándo', 'Cómo comprar', 'Confianza'] as const`
  - `partesHechas(f: Record<string, unknown>, fotos: number): { hechas: number; total: 7; faltan: string[] }`. Reglas: Identidad = nombre + logo + frase + rubro · Qué ofrecés = ≥ 3 productos + descripción ≥ 80 · Fotos = ≥ 2 · Pyme a pyme = vendeA + factura definida · Dónde y cuándo = ciudad + cobertura + (horarios, si atiende en local o con cita) · Cómo comprar = whatsapp + pagos + envio · Confianza = desde.
  - `sugerencias(f, fotos): { campo: string; paso: number; texto: string }[]`, como mucho 3, en este orden y con estos textos exactos:
    - horarios: `Agregá tus horarios y la gente va a ver "Abierto ahora".`
    - fotos: `Subí al menos 2 fotos de tus trabajos: muestran lo que hacés mejor que cualquier texto.`
    - pagos: `Contá cómo cobrás y te escriben ya sabiendo cómo pagar.`
    - precios: `Poné algún precio "desde" y te escriben quienes ya saben cuánto sale.`
    - desde: `Contá desde qué año trabajás.`
    - busca: `Contá qué buscás comprar y otras pymes te pueden ofrecer.`
  - `TEXTO_PARTES(hechas: number) = 'Tu ficha tiene ' + hechas + ' de 7 partes'`.

- [x] **Step 1: Write the failing tests**: ficha vacía → 0 de 7; ficha "lista" de `tests/apoyo/solicitud.ts` (`fichaValida()`) con 0 fotos → sin "Fotos" y con sugerencia de fotos; sin horarios y `atencion: ['envios']` → "Dónde y cuándo" cuenta como hecha (lo que no aplica cuenta como completo); nunca más de 3 sugerencias; ningún texto tiene una cifra inventada (`/\d/` solo en "2 fotos").
- [x] **Step 2: Run.** Expected: FAIL.
- [x] **Step 3: Implement.**
- [x] **Step 4: Run.** Expected: PASS.
- [x] **Step 5: Commit** "Formulario: partes de la ficha y sugerencias".

### Task 4: Guardado del borrador (texto e imágenes)

**Files:**
- Create: `src/lib/alta/formulario/guardado.ts`
- Test: `tests/formulario-guardado.test.ts`

**Interfaces:**
- Consumes: `Borrador`, `borradorVacio` (Task 1).
- Produces:
  - `CLAVE_BORRADOR = 'elegipyme:borrador'`
  - `interface Almacen { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }` (la forma de `localStorage`).
  - `guardarBorrador(almacen: Almacen | undefined, b: Borrador, ahora: Date): string | undefined`: guarda con `guardado = ahora.toISOString()` y devuelve la hora "14:32"; si no hay almacén o tira (cuota, modo privado), devuelve `undefined` sin tirar.
  - `leerBorrador(almacen: Almacen | undefined): Borrador | undefined`: `undefined` si no hay, si no es JSON o si `version !== 1`.
  - `borrarBorrador(almacen: Almacen | undefined): void`
  - `interface CajaImagenes { poner(clave: 'logo' | `foto-${number}`, b: Blob): Promise<void>; sacar(clave: string): Promise<Blob | undefined>; vaciar(): Promise<void> }`
  - `abrirCajaImagenes(idb: IDBFactory | undefined): Promise<CajaImagenes | undefined>`: base `elegipyme`, almacén `imagenes`; `undefined` si no hay IndexedDB o falla al abrir.

- [x] **Step 1: Write the failing tests** con un almacén de mentira (Map) y uno que tira en `setItem`: ida y vuelta conserva todo; `guardarBorrador` con el que tira → `undefined`, sin excepción; `leerBorrador` con `'{'` → `undefined`; con `version: 2` → `undefined`; `guardarBorrador(undefined, …)` → `undefined`; `abrirCajaImagenes(undefined)` → `undefined`.
- [x] **Step 2: Run.** Expected: FAIL.
- [x] **Step 3: Implement.** La parte de IndexedDB no se prueba en vitest (no hay IDB en node); la cubre la captura de Task 11 y el E2E de EP-020.
- [x] **Step 4: Run.** Expected: PASS.
- [x] **Step 5: Commit** "Formulario: borrador en localStorage e imágenes en IndexedDB".

### Task 5: Envío y respuesta

**Files:**
- Create: `src/lib/alta/formulario/envio.ts`
- Test: `tests/formulario-envio.test.ts`

**Interfaces:**
- Consumes: `armarFicha`, `armarPrivado` (Task 1); `ENCABEZADO_TURNSTILE`, `recibirSolicitud`, `type Dependencias` de `src/lib/alta/recibir.ts` (en la prueba).
- Produces:
  - `armarFormulario(b: Borrador, logo: Blob, fotos: Blob[]): FormData`: campos `ficha` (JSON sin `logo` ni URLs de fotos; `fotos` con solo `{ pie? }` por foto), `privado` (JSON), `logo` (File `logo.<ext>`), `fotos` (un File por foto). El tipo de cada File es el del Blob.
  - `type Resultado = { ok: true; id: string } | { ok: false; mensaje: string; errores: ErrorDeCampo[] }`
  - `leerRespuesta(estado: number, cuerpo: unknown): Resultado`, con estos mensajes:
    - 400: `Revisá lo marcado.` + `errores` del cuerpo (o `[]`).
    - 403 y 500 y red caída: `No se pudo enviar. Tocá de nuevo.`
    - 413: el mensaje del primer error del cuerpo.
    - 429: `Mandaste varias fichas en la última hora. Probá de nuevo más tarde.`
    - 503: `Todavía no estamos recibiendo fichas por acá. Probá más tarde.`
  - `enviarFicha(f: typeof fetch, form: FormData, token: string): Promise<Resultado>`: POST a `/api/solicitudes` con el encabezado del token; si `fetch` tira → el mensaje de red caída.

- [x] **Step 1: Write the failing tests**: un borrador completo + logo PNG de 300 × 300 hecho con sharp (como `tests/alta-recibir.test.ts`) pasa por `armarFormulario` y `recibirSolicitud` (con las dependencias de prueba de ese archivo: D1 de `crearD1()`, caja en memoria) y da 201: el formulario y la Function hablan el mismo idioma. Cada código de `leerRespuesta`. `enviarFicha` con un `fetch` que tira → `ok: false` y el mensaje de red. El JSON de `ficha` no trae ninguna clave privada.
- [x] **Step 2: Run.** Expected: FAIL.
- [x] **Step 3: Implement.**
- [x] **Step 4: Run.** Expected: PASS.
- [x] **Step 5: Commit** "Formulario: envío a /api/solicitudes y lectura de la respuesta".

### Task 6: Recorte del logo

**Files:**
- Create: `src/lib/alta/formulario/recorte.ts`
- Test: `tests/formulario-recorte.test.ts`

**Interfaces:**
- Produces:
  - `interface Recorte { zoom: number; x: number; y: number }` (zoom 1 = el lado corto entra entero; x e y = centro del recorte en px de la imagen original).
  - `recorteInicial(ancho: number, alto: number): Recorte` (centrado, zoom 1).
  - `acercar(r, ancho, alto)`, `alejar(r, ancho, alto)`: zoom × 1,25 / ÷ 1,25, entre 1 y 4.
  - `mover(r, dx: -1|0|1, dy: -1|0|1, ancho, alto)`: un paso = 10 % del lado del recorte.
  - `region(r, ancho, alto): { sx: number; sy: number; lado: number }`: siempre dentro de la imagen.
  - `nitidez(lado: number): 'bien' | 'justa' | 'chica'` (≥ 400, ≥ 200, < 200).
  - `MENSAJES_NITIDEZ`: justa → `Tu logo es chico y puede verse borroso. Si tenés uno más grande, subilo. Si no, seguí igual.`; chica → `Tu logo es muy chico. Buscá uno más grande o sacale una foto al cartel.`

- [x] **Step 1: Write the failing tests**: imagen 1000 × 500 → región inicial `{ sx: 250, sy: 0, lado: 500 }`; acercar dos veces y mover a la izquierda diez veces → `sx` nunca < 0; alejar desde zoom 1 queda en 1; `nitidez(400)`, `(399)`, `(199)`.
- [x] **Step 2: Run.** Expected: FAIL.
- [x] **Step 3: Implement.**
- [x] **Step 4: Run.** Expected: PASS.
- [x] **Step 5: Commit** "Formulario: cuentas del recorte y nitidez del logo".

### Task 7: Vista previa de la ficha

**Files:**
- Create: `src/lib/alta/formulario/vista-previa.ts`
- Test: `tests/formulario-vista-previa.test.ts`

**Interfaces:**
- Consumes: `tarjetaHtml`, `esc` de `src/islands/tarjeta-html.ts`; `TEXTO_*` de `src/lib/ficha/textos.ts`; `RUBROS`.
- Produces: `vistaPreviaHtml(f: Record<string, unknown>, imagenes: { logo?: string; fotos: { url: string; pie?: string }[] }): string`. Arma, en este orden y solo con lo que hay: la tarjeta tal como sale en el buscador; cabecera (logo, nombre, rubro y ciudad, frase); "Lo que ofrece" (productos como chips, descripción, precios "Desde Gs. 25.000"); fotos con pie; "Pyme a pyme" (le vende a, lo que busca, factura solo si es sí); "Dónde y cuándo" (ciudad, barrio, cobertura, horarios); "Cómo comprar" (WhatsApp mostrado, pagos, envío). Usa las clases de los componentes de `src/components/ficha/` (mismas clases, mismo orden de bloques).

- [x] **Step 1: Write the failing tests**: ficha vacía → solo el texto `Tu ficha va a aparecer acá mientras la cargás.`; con `nombre: '<b>X</b>'` sale escapado; nunca aparecen `undefined`, `—`, `Sin datos` ni `null` (prueba con `fichaValida()` y con una ficha a medias); sin precios no hay "Lo que ofrece" vacío (la sección no existe si no tiene nada); con `factura: false` no dice nada de factura; ninguna clave de `campos-privados.json` aparece en el HTML.
- [x] **Step 2: Run.** Expected: FAIL.
- [x] **Step 3: Implement.**
- [x] **Step 4: Run.** Expected: PASS.
- [x] **Step 5: Commit** "Formulario: vista previa de la ficha en el navegador".

### Task 8: Página y pasos 0 a 2

**Files:**
- Create: `src/pages/sumate/cargar.astro`, `src/islands/formulario/index.ts`, `src/islands/formulario/campos.ts`
- Modify: `src/config.ts` (`TURNSTILE_SITE_KEY = leer(env.PUBLIC_TURNSTILE_SITE_KEY)`, `WHATSAPP_AYUDA = leer(env.PUBLIC_WHATSAPP_AYUDA)`), `src/pages/sitemap.xml.ts` (sin `/sumate/cargar`, si lista páginas sueltas), `.env.example` si existe.

**Interfaces:**
- Consumes: Tasks 1, 2, 3, 4, 7.
- Produces: la página con `<form id="formulario" novalidate data-sitekey data-ayuda data-sitio>`, un `<section data-paso="N">` por paso (0 a 6) más `data-paso="fin"`, cada campo con `data-campo="<clave>"`, un `<p class="error" data-error="<clave>" id="error-<clave>">` y `aria-describedby`; la columna de vista previa `#vista-previa` (al costado desde 1024 px; en celular, botón "Ver mi ficha" que abre un `<dialog>`); el indicador `Paso N de 6: <título>` y "Te lleva unos 10 minutos"; el sello "Guardado HH:MM" (`role="status"`). `index.ts` exporta `iniciar()` y maneja: navegación (`data-ir`, `data-sig`), foco al `h2` del paso, validación al salir del campo (`erroresDelPaso` filtrado a ese campo), "Seguir" que lleva al primer faltante y lo nombra en `[data-aviso]`, guardado al cambiar cualquier campo, y el aviso "Tenés una ficha a medio cargar de X. Seguir donde quedé / Empezar de nuevo".

- [x] **Step 1: Write the failing test** `tests/formulario-pagina.test.ts`: lee `dist/sumate/cargar/index.html` (saltea con `it.skipIf(!existsSync(...))` solo si no hay build; la cadena completa siempre buildea antes) y verifica: `noindex`; un `data-paso` por cada 0..6 y `fin`; ningún `name="`/`"`/`data-` con una clave privada; cada `data-campo` tiene su `data-error`; cada `<label for>` apunta a un `id` que existe.
- [x] **Step 2: Run build + test.** Expected: FAIL (no existe la página).
- [x] **Step 3: Implement** la página (pasos 0, 1 y 2 con su marcado completo; 3 a 6 como secciones con su `h2` y la botonera, que se completan en Tasks 9 y 10) y la isla. Paso 0: textos de la maqueta, "Tené a mano", link "¿No tenés logo?" que abre la guía del paso 3. Paso 1: nombre, rubro con botones (lista de `RUBROS` con su `TileRubro`), hasta 2 rubros más (plegado), frase con contador "Te quedan N letras". Paso 2: productos como etiquetas (Enter o coma agrega; botón × para sacar), descripción con las tres preguntas de guía y contador, le vendo a, lo que busco (plegado), precios hasta 5 filas (plegado). `sumate.astro`: con `TURNSTILE_SITE_KEY`, los dos botones llevan a `/sumate/cargar` sin `target="_blank"`; sin clave, como hoy.
- [x] **Step 4: Run** `pnpm build && pnpm validate:build && pnpm vitest run tests/formulario-pagina.test.ts`. Expected: PASS. Captura a 360 px de los pasos 0, 1 y 2 y de la vista previa abierta.
- [x] **Step 5: Commit** "Formulario: página /sumate/cargar con los pasos 0 a 2".

### Task 9: Taller de logo y fotos (paso 3)

**Files:**
- Create: `src/islands/formulario/imagenes.ts`, `src/islands/formulario/logo.ts`, `src/islands/formulario/fotos.ts`
- Modify: `src/pages/sumate/cargar.astro` (marcado del paso 3), `src/islands/formulario/index.ts`

**Interfaces:**
- Consumes: Task 6 (`recorte.ts`), Task 4 (`CajaImagenes`).
- Produces:
  - `imagenes.ts`: `abrirImagen(f: File): Promise<ImageBitmap | { error: string }>` (el mensaje de HEIC de Ruling 4; > 25 MB → `Esa imagen pesa demasiado. Probá con otra.`), `dibujarLogo(img: ImageBitmap, r: Recorte, fondoBlanco: boolean): Promise<Blob>` (800 × 800), `achicarFoto(img: ImageBitmap): Promise<Blob>` (lado mayor 1600), `formatoSalida(): 'image/webp' | 'image/png'` (prueba `canvas.toDataURL('image/webp')`).
  - `logo.ts`: zona "Tocá acá para elegir tu logo" (`accept="image/jpeg,image/png,image/webp,image/heic,image/heif"`), recorte con botones + y − y flechas, "Poner fondo blanco" (`aria-pressed`), mensaje de nitidez, vista en tres tamaños reales (tarjeta 56 px, ficha 96 px, cartel 160 px), "Qué no vale" (fotos de personas, de productos, capturas), guía sin logo (Canva, texto para una IA con su nombre y rubro ya puestos y botón "Copiar el texto", foto del cartel). Guarda el Blob en la caja con clave `logo`.
  - `fotos.ts`: "Elegir fotos" (múltiple, hasta 8), cada foto con miniatura, pie (máx. 80), "Subir"/"Bajar" para ordenar y "Sacar". Guarda `foto-0`…`foto-7` y los pies en `borrador.pies`.
- Al volver al formulario, logo y fotos se recuperan de la caja.

- [x] **Step 1:** No hay prueba unitaria del canvas. Prueba manual con Playwright a 360 px (script en el scratchpad): subir un PNG de 1000 × 500, acercar, poner fondo blanco, ver los tres tamaños; subir 3 fotos, reordenar, recargar la página y ver que siguen ahí. Captura.
- [x] **Step 2: Implement.**
- [x] **Step 3: Run** `pnpm check && pnpm build && pnpm validate:build` y el script. Expected: todo bien, capturas sin desbordes a 360 px.
- [x] **Step 4: Commit** "Formulario: taller de logo y fotos de trabajos".

### Task 10: Pasos 4 a 6, envío y pantalla final

**Files:**
- Create: `src/islands/formulario/privados.ts`, `src/islands/formulario/enviar.ts`
- Modify: `src/pages/sumate/cargar.astro`, `src/islands/formulario/index.ts`

**Interfaces:**
- Consumes: Tasks 1, 2, 3, 5, 7.
- Produces:
  - Paso 4: cómo atendés, ciudad (`<input list>` con `CIUDADES`), barrio, cobertura (si "varias ciudades": etiquetas de ciudades), envío, horarios por día con plantillas ("Lunes a viernes de 8 a 17", "Lunes a sábado de 8 a 18", "Todos los días") y filas editables (abre/cierra), dirección y referencia solo si "Local a la calle", con "No quiero mostrar mi dirección".
  - Paso 5: WhatsApp con "Lo vamos a guardar como +595 981 123 456" y "Probar mi número" (abre `wa.me` en otra pestaña), pagos, factura, cómo pedir (hasta 3 pasos), desde qué año, redes de `REDES` + web + email público (plegado).
  - Paso 6, parte 1 (`privados.ts`, `dibujarPrivados(contenedor: HTMLElement): void`): título fijo **"Esto no se publica. Es solo para confirmar que el negocio es tuyo."**, nombre y apellido, cargo, WhatsApp de contacto con "Es el mismo de ventas", email, RUC o cédula (un campo, `leerDocumento`), razón social, ¿sos socia? sí / no / quiero serlo, número de socia (si "sí"), cómo te enteraste. Las claves privadas viven solo en este archivo `.ts`.
  - Paso 6, parte 2: vista previa grande, "Tu ficha tiene N de 7 partes", hasta 3 sugerencias con "Agregar ahora" (lleva al paso del campo), las dos casillas y "Enviar para revisión".
  - `enviar.ts`: `pedirToken(sitekey: string): Promise<string>` (carga `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit` recién acá, widget invisible) y el envío con `enviarFicha`. Botón "Enviando…" desactivado mientras tanto. Error 400 → lleva al paso del primer error y lo marca. Otro error → mensaje en `[data-aviso]`, el borrador queda.
  - Pantalla final: "Recibimos tu ficha. La revisamos y te avisamos por WhatsApp al 0981 …", el link que va a tener (`<sitio>/<slugificar(nombre)>`, con "Todavía no funciona: se activa cuando aprobemos tu ficha."), qué pasa ahora, sin plazos. Borra borrador e imágenes.

- [x] **Step 1: Write the failing test** en `tests/formulario-pagina.test.ts`: el HTML compilado no trae `challenges.cloudflare.com` (Turnstile se carga recién al enviar) y no trae `Esto no se publica` (lo dibuja la isla).
- [x] **Step 2: Run.** Expected: FAIL solo si algo se coló al HTML; si pasa de entrada, sigue igual como guarda.
- [x] **Step 3: Implement.**
- [x] **Step 4: Run** la cadena completa. Prueba manual a 360 px con Playwright contra `wrangler pages dev dist` con D1 local (`wrangler d1 migrations apply elegipyme --local`), R2 local y la clave de prueba de Turnstile que siempre pasa (`1x00000000000000000000AA` / secreto `1x0000000000000000000000000000000AA`): llenar todo, enviar, ver la pantalla final y la fila en D1 local. Capturas de los pasos 4, 5, 6 y final.
- [x] **Step 5: Commit** "Formulario: dónde y cuándo, contacto, tus datos, envío y pantalla final".

### Task 11: Cierre

**Files:**
- Modify: `ROADMAP.md` (EP-010 a EP-013 hechos, con lo que se postergó), `docs/decisiones.md` (Rulings 1, 2, 5 y 6 como propuestas al dueño), `docs/cloudflare-alta.md` (variables `PUBLIC_TURNSTILE_SITE_KEY` y `PUBLIC_WHATSAPP_AYUDA`), `README.md` (árbol), este plan (casillas).

- [x] **Step 1:** Medí el peso de la isla (`ls -l dist/_astro/*.js` y gzip); anotalo en el ROADMAP. Si pasa de 100 KB comprimido, anotalo como pendiente.
- [ ] **Step 2:** Cadena completa y `wrangler pages functions build`. Expected: todo en verde.
- [ ] **Step 3:** Revisión de toda la rama con un revisor aparte (opus), arreglos y commit.
- [ ] **Step 4: Commit** "Fase 1B: formulario hecho; EP-010 a EP-013".
