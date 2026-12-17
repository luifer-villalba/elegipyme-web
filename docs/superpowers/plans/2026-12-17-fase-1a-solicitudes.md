# Fase 1A · Recibir solicitudes: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Una Function `POST /api/solicitudes` que recibe el alta de una pyme (datos + logo + fotos), la controla y la guarda en D1 y R2 como "recibida", con los chequeos automáticos hechos. Cubre EP-014 y EP-015.

**Architecture:** Toda la lógica vive en `src/lib/alta/` como funciones puras o con dependencias inyectadas (base, guardar imagen, Turnstile, hora), probadas con Vitest sobre `node:sqlite` con las migraciones reales. `functions/api/solicitudes.ts` es un adaptador fino de Cloudflare Pages Functions que arma esas dependencias con los bindings. Nada de esto toca el sitio estático.

**Tech Stack:** TypeScript, Zod 4 (`astro/zod`), Cloudflare Pages Functions + D1 + R2 + Turnstile, Vitest, `node:sqlite` para las pruebas, sharp (ya instalado) para generar imágenes de prueba.

**Spec:** `docs/superpowers/specs/2026-12-16-alta-de-pymes-design.md` (secciones 3, 4, 5 "Chequeos automáticos" y 7). Decisiones: `docs/decisiones.md` (D-001 a D-017).

## Global Constraints

- Español de Paraguay con voseo en nombres, comentarios, mensajes y commits ("Subí el logo", no "Sube").
- Los mensajes de error dicen qué hacer, sin culpar: "Al logo le falta nitidez…", nunca "inválido".
- Datos privados (`src/lib/ficha/campos-privados.json`) solo van a la tabla `privados`. Nunca a `fichas.datos`, a un log, a `console.*` ni a la respuesta HTTP.
- La IP nunca se guarda: solo `SHA-256(SAL_IP + ip)` en hexadecimal.
- Sin dependencias nuevas. Tipos de Cloudflare: interfaces mínimas propias en `src/lib/alta/tipos.ts` (no instalar `@cloudflare/workers-types`).
- `src/lib/alta/` no importa nada de Node (`node:*`, `fs`, `sharp`): corre en Workers. Solo las pruebas usan Node.
- Imágenes: `image/webp`, `image/jpeg` o `image/png`; máximo 10 MB cada una (10 × 1024 × 1024 bytes); logo obligatorio; hasta 8 fotos.
- Límite: 5 envíos por IP (por su hash) en 60 minutos.
- No crear recursos en Cloudflare, no tocar la base remota, no hacer push. Las pruebas usan `node:sqlite` en memoria.
- Al correr pnpm, siempre con `| tail` o `| grep`. Nunca imprimir archivos de `dist/`. Leer archivos de más de 200 líneas por partes.
- Cadena completa antes de cada commit: `pnpm lint && pnpm lint:tokens && pnpm check && pnpm test` (y `pnpm build && pnpm validate:build` en la tarea 7).

## Review Focus

1. Un campo privado mandado dentro de `ficha` (por ejemplo `ficha.ruc`): tiene que rechazarse o descartarse, nunca terminar en `fichas.datos`. Prueba en la tarea 6.
2. `ficha` o `privado` que no son JSON, o un formulario sin esos campos: 400 con mensaje claro, no 500. Prueba en la tarea 6.
3. Un archivo que dice ser `image/png` pero no lo es: 400 "No pudimos leer la imagen", sin guardar nada en R2 ni en D1. Prueba en la tarea 6.
4. Falla la base a mitad del guardado: no queda una ficha sin su fila de `privados` (se guarda en un solo `batch`). Prueba en la tarea 5.
5. Sin binding `DB` (el proyecto de Pages todavía no lo tiene): 503 con `error: 'sin-base'`, nunca una excepción. Prueba en la tarea 6.

---

### Task 1: Migración 0002 (chequeos, envíos y padrón)

**Files:**
- Create: `migrations/0002_solicitudes.sql`
- Modify: `tests/migraciones.test.ts` (aplicar 0001 y 0002 en el `beforeEach`, y casos nuevos)

**Interfaces:**
- Produces: columna `fichas.chequeos TEXT` (JSON o NULL, `CHECK (chequeos IS NULL OR json_valid(chequeos))`); tabla `envios (ip TEXT NOT NULL, cuando TEXT NOT NULL DEFAULT (datetime('now')))` con índice `envios_por_ip (ip, cuando)`; tabla `padron (nombre TEXT NOT NULL, ruc TEXT)` con índices `padron_por_nombre (nombre)` y `padron_por_ruc (ruc)`. `padron.nombre` se guarda normalizado (`normalizar()` de `src/lib/texto.ts`); la carga del padrón queda fuera de este plan.

- [x] **Step 1: Pruebas** en `tests/migraciones.test.ts`, describe `migración 0002`: `fichas.chequeos` acepta `'{"celular":true}'` y NULL y rechaza `'no es json'` (`/CHECK/`); `envios` guarda una fila con `cuando` por defecto no nulo; `padron` acepta una fila con `ruc` NULL. Las pruebas de 0001 siguen pasando con las dos migraciones aplicadas.
- [x] **Step 2:** `pnpm vitest run tests/migraciones.test.ts | tail -5` → fallan las nuevas.
- [x] **Step 3:** Escribir `migrations/0002_solicitudes.sql` (`ALTER TABLE fichas ADD COLUMN …`, `CREATE TABLE …`, con un comentario arriba que diga para qué es cada cosa).
- [x] **Step 4:** Pasan.
- [x] **Step 5:** Commit "Migración 0002: chequeos, envíos por IP y padrón de socias".

### Task 2: Nivel de la ficha

**Files:**
- Create: `src/lib/alta/nivel.ts`
- Test: `tests/alta-nivel.test.ts`

**Interfaces:**
- Consumes: `Ficha`, `solicitudSchema` de `src/lib/ficha/esquema.ts`.
- Produces: `type Nivel = 'lista' | 'completa' | 'destacable'`; `calcularNivel(f: Ficha): Nivel | null` (null si no pasa `solicitudSchema`).

Reglas (spec §3, "Indicador de ficha completa"):
- **lista**: pasa `solicitudSchema`.
- **completa**: lista + al menos 2 fotos + `pagos` con algo + `envio` con algo + horarios. Los horarios no aplican (cuentan como completos) si `atencion` no incluye `local` ni `cita`.
- **destacable**: completa + `precios` con algo + `preguntas` con algo + `desde` + `busca` con algo.

- [x] **Step 1: Pruebas** con una ficha base que pasa `solicitudSchema` (armarla en el test con logo `https://imagenes.elegipyme.org/logos/x.webp`, frase, 3 productos, descripción de 80+ letras, `vendeA`, WhatsApp válido de `parsearTelefono('0981234567')`, `atencion: ['envios']`, ciudad y cobertura): base → `'lista'`; sin logo → `null`; base + 2 fotos + pagos + envio → `'completa'` (sin horarios, porque solo hace envíos); la misma con `atencion: ['local']` y sin horarios → `'lista'`; con horarios → `'completa'`; completa + precios + preguntas + desde + busca → `'destacable'`; completa + todo eso menos `busca` → `'completa'`.
- [x] **Step 2:** Fallan.
- [x] **Step 3:** Implementar.
- [x] **Step 4:** Pasan.
- [x] **Step 5:** Commit "Nivel de la ficha: lista, completa, destacable".

### Task 3: Leer y revisar imágenes

**Files:**
- Create: `src/lib/alta/imagen.ts`
- Test: `tests/alta-imagen.test.ts`

**Interfaces:**
- Produces:
  - `TIPOS_IMAGEN = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' } as const`
  - `MAX_BYTES_IMAGEN = 10 * 1024 * 1024`
  - `LOGO_MINIMO = 200` (lado en px por debajo del cual el chequeo del logo dice `'chico'`)
  - `medirImagen(bytes: Uint8Array): { tipo: keyof typeof TIPOS_IMAGEN; ancho: number; alto: number } | undefined`: lee la cabecera real (PNG: IHDR; JPEG: primer marcador SOF0–SOF15 salvo C4, C8 y CC; WebP: `VP8 `, `VP8L` y `VP8X`). No confía en el tipo que manda el navegador.
  - `revisarImagen(archivo: { type: string; size: number }, bytes: Uint8Array): { ok: true; tipo: …; extension: string; ancho: number; alto: number } | { ok: false; mensaje: string }`. Mensajes: tipo no permitido → "Subí la imagen en JPG, PNG o WebP."; más de 10 MB → "La imagen pesa más de 10 MB. Probá con una más chica."; no se puede medir, o el tipo real no coincide con `archivo.type` → "No pudimos leer la imagen. Probá con otra."

- [x] **Step 1: Pruebas** generando imágenes reales con sharp en el test (`sharp({ create: { width: 300, height: 150, channels: 3, background: '#ffffff' } }).png().toBuffer()`, y lo mismo en `.jpeg()`, `.webp()` y `.webp({ lossless: true })`): `medirImagen` da tipo, ancho 300 y alto 150 en los cuatro casos; bytes al azar → `undefined`; `revisarImagen` con PNG declarado como `image/png` → ok con extensión `png`; un PNG declarado `image/jpeg` → el mensaje de "No pudimos leer"; `type: 'image/gif'` → el mensaje de JPG, PNG o WebP; `size` de 10 MB + 1 → el mensaje de 10 MB.
- [x] **Step 2:** Fallan.
- [x] **Step 3:** Implementar con `DataView`, sin dependencias.
- [x] **Step 4:** Pasan.
- [x] **Step 5:** Commit "Imágenes del alta: tipo real, tamaño y medidas".

### Task 4: Chequeos automáticos (parte pura)

**Files:**
- Create: `src/lib/alta/chequeos.ts`
- Test: `tests/alta-chequeos.test.ts`

**Interfaces:**
- Consumes: `normalizar`, `distancia` de `src/lib/texto.ts`; `Ficha`, `Privado`.
- Produces:
  - `interface Chequeos { duplicados: string[]; celular: boolean; logo: 'ok' | 'chico'; socia: 'coincide' | 'no-coincide' | 'revisar' | null }`. `duplicados` son textos para el dueño, como `'Mismo WhatsApp que "Dulces Mirta"'`, `'Mismo RUC que "Dulces Mirta"'`, `'Nombre parecido a "Dulces Mirta"'`.
  - `nombreParecido(a: string, b: string): boolean`: true si, normalizados y sin palabras como "sa", "srl", "eirl", "de", "la", "el", son iguales, o uno contiene al otro con al menos 5 letras, o su `distancia` es ≤ 2 y miden 6 letras o más.
  - `interface Candidata { id: string; nombre: string; whatsapp?: string; ruc?: string }` (lo que devuelve la base, tarea 5).
  - `armarChequeos(entrada: { ficha: Ficha; privado: Privado; logo: { ancho: number; alto: number }; candidatas: Candidata[]; padron: 'coincide' | 'no-coincide' | 'revisar' | null }): Chequeos`. `celular` = `ficha.whatsapp?.whatsapp` existe. `logo` = `'chico'` si el lado menor es menor que `LOGO_MINIMO`. `socia` = `padron` tal cual (lo decide la tarea 5).

- [x] **Step 1: Pruebas:** `nombreParecido('Dulces Mirta', 'Dulces Mirta Express')` → true; `('Panadería Don Luis', 'PANADERIA DON LUIS S.A.')` → true; `('Ferretería Sur', 'Joyería Norte')` → false; `('Rincon de Paz', 'Rincón de Pas')` → true; `('Pan', 'Panadería')` → false (menos de 5 letras). `armarChequeos` con una candidata del mismo WhatsApp → `duplicados` tiene `'Mismo WhatsApp que "X"'`; con el mismo RUC → `'Mismo RUC que "X"'`; con nombre parecido → `'Nombre parecido a "X"'`; una candidata que cumple las tres da una sola línea por candidata, la de WhatsApp primero (orden: WhatsApp, RUC, nombre); logo de 150×400 → `'chico'`; 200×200 → `'ok'`.
- [x] **Step 2:** Fallan.
- [x] **Step 3:** Implementar.
- [x] **Step 4:** Pasan.
- [x] **Step 5:** Commit "Chequeos del alta: duplicados, celular, logo y padrón".

### Task 5: La base del alta

**Files:**
- Create: `src/lib/alta/tipos.ts`, `src/lib/alta/base.ts`
- Create: `tests/apoyo/d1-sqlite.ts` (D1 falso sobre `node:sqlite` que aplica `migrations/0001_alta.sql` y `0002_solicitudes.sql`)
- Test: `tests/alta-base.test.ts`

**Interfaces:**
- Produces en `tipos.ts` (subconjunto de la API de Cloudflare, para no depender de sus tipos):
  - `interface Sentencia { bind(...v: unknown[]): Sentencia; first<T>(): Promise<T | null>; all<T>(): Promise<{ results: T[] }>; run(): Promise<unknown> }`
  - `interface BaseD1 { prepare(sql: string): Sentencia; batch(s: Sentencia[]): Promise<unknown[]> }`
  - `interface CajaR2 { put(clave: string, valor: Uint8Array, opciones?: { httpMetadata?: { contentType?: string } }): Promise<unknown> }`
- Produces en `base.ts`:
  - `contarEnvios(db: BaseD1, ip: string, desde: string): Promise<number>` (filas de `envios` con ese hash y `cuando >= desde`; `desde` en formato `YYYY-MM-DD HH:MM:SS` UTC, como `datetime('now')`)
  - `registrarEnvio(db: BaseD1, ip: string): Promise<void>`
  - `buscarCandidatas(db: BaseD1, f: { whatsapp?: string; ruc?: string }): Promise<Candidata[]>`: fichas no rechazadas con el mismo `json_extract(fichas.datos, '$.whatsapp.whatsapp')` o el mismo `json_extract(privados.datos, '$.ruc')`, y además todas las fichas no rechazadas con su nombre (para el parecido; el directorio es chico). Devuelve `{ id, nombre, whatsapp, ruc }` sin otros datos privados.
  - `cruzarPadron(db: BaseD1, p: { esSocia: Privado['esSocia']; ruc?: string; razonSocial?: string }, nombre: string): Promise<Chequeos['socia']>`: `null` si `esSocia !== 'si'`; `'revisar'` si `padron` está vacía; `'coincide'` si hay fila con ese RUC o con `nombre` igual a `normalizar(nombre)` o a `normalizar(razonSocial)`; si no, `'no-coincide'`.
  - `guardarSolicitud(db: BaseD1, s: { id: string; ficha: Ficha; privado: Privado; nivel: Nivel | null; chequeos: Chequeos }): Promise<void>`: un solo `db.batch` con el INSERT en `fichas` (estado por defecto `recibida`, sin slug), en `privados` y en `eventos` (`quien: 'formulario'`, `accion: 'recibida'`, `detalle` NULL).

- [x] **Step 1: Apoyo de pruebas** `tests/apoyo/d1-sqlite.ts`: `crearD1(): BaseD1 & { sqlite: DatabaseSync }`. `batch` corre todo dentro de `BEGIN`/`COMMIT` y hace `ROLLBACK` si una falla (como D1).
- [x] **Step 2: Pruebas:** contar y registrar envíos (2 registros → 2; con `desde` en el futuro → 0); `buscarCandidatas` encuentra por WhatsApp y por RUC, no devuelve rechazadas y el resultado no trae claves privadas salvo `ruc`; `cruzarPadron` en sus cuatro salidas; `guardarSolicitud` deja una fila en cada tabla con `estado = 'recibida'` y `chequeos` JSON; si el INSERT de `privados` falla (forzalo con un id de ficha repetido en una segunda llamada), no queda ninguna fila nueva de esa llamada (Review Focus 4).
- [x] **Step 3:** Fallan.
- [x] **Step 4:** Implementar `tipos.ts` y `base.ts`.
- [x] **Step 5:** Pasan.
- [x] **Step 6:** Commit "Base del alta: envíos, candidatas, padrón y guardado en un solo batch".

### Task 6: Recibir la solicitud

**Files:**
- Create: `src/lib/alta/recibir.ts`
- Test: `tests/alta-recibir.test.ts`

**Interfaces:**
- Consumes: todo lo de las tareas 2 a 5; `solicitudSchema`, `privadoSchema`, `CAMPOS_PRIVADOS`; `REDES` de `src/data/redes.ts`.
- Produces:
  - `interface Dependencias { db?: BaseD1; imagenes?: CajaR2; urlImagenes?: string; verificarTurnstile: (token: string, ip: string) => Promise<boolean>; sal: string; ahora: () => Date; nuevoId: () => string }`
  - `recibirSolicitud(pedido: Request, d: Dependencias): Promise<Response>`
  - `MAX_ENVIOS_POR_HORA = 5`

Contrato del pedido (`multipart/form-data`):
- `ficha`: JSON de la ficha **sin** `logo` ni URLs de fotos. Si trae `fotos`, son `[{ pie? }]` en el mismo orden que los archivos.
- `privado`: JSON de los datos privados.
- `cf-turnstile-response`: token de Turnstile.
- `logo`: un archivo. `fotos`: 0 a 8 archivos, en orden.
- IP: cabecera `CF-Connecting-IP` (si falta, `'desconocida'`).

Orden y respuestas (todas JSON, `content-type: application/json; charset=utf-8`):
1. Sin `db`, `imagenes` o `urlImagenes` → 503 `{ ok: false, error: 'sin-base' }`.
2. No es multipart, o falta `ficha` o `privado`, o no son JSON → 400 `{ ok: false, errores: [{ campo: 'formulario', mensaje: 'No pudimos leer lo que mandaste. Recargá la página y probá de nuevo.' }] }`.
3. Turnstile no pasa → 403 `{ ok: false, error: 'turnstile' }`.
4. `contarEnvios` de la última hora ≥ 5 → 429 `{ ok: false, error: 'limite' }`.
5. `ficha` trae una clave de `CAMPOS_PRIVADOS` → se descarta antes de validar (nunca llega a `fichas.datos`).
6. `redes[].clave` que no está en `REDES` → error de campo `redes`. Cantidad de `ficha.fotos` distinta de los archivos `fotos` → error de campo `fotos`: "Volvé a subir las fotos.". Más de 8 fotos → error `fotos`.
7. `revisarImagen` del logo y de cada foto; un error va con campo `logo` o `fotos.<n>`.
8. Se completan `logo` = `${urlImagenes}/logos/${id}.${ext}` y `fotos[n].url` = `${urlImagenes}/fotos/${id}/${n + 1}.${ext}`, y se valida con `solicitudSchema` y `privadoSchema`. Errores de Zod → 400 `{ ok: false, errores: [{ campo: issue.path.join('.'), mensaje }] }`, con los de la ficha primero.
9. Recién con todo válido: se suben las imágenes a R2 (con `contentType`), `registrarEnvio`, chequeos (`buscarCandidatas`, `cruzarPadron`, `armarChequeos`), `calcularNivel`, `guardarSolicitud`. → 201 `{ ok: true, id }`.
10. Cualquier excepción → 500 `{ ok: false, error: 'interno' }`, con `console.error('[solicitudes]', error.message)` y nada de los datos.

- [x] **Step 1: Pruebas** con el D1 falso de la tarea 5, una `CajaR2` falsa que guarda en un `Map`, Turnstile falso y una ficha + privado válidos armados en el test, imágenes de sharp: pedido completo → 201, una fila en `fichas` con `logo` `https://img.test/logos/<id>.png` y fotos con URL, una en `privados`, el `Map` de R2 con las claves; sin `db` → 503 (Review Focus 5); `ficha` que no es JSON → 400 con campo `formulario` (Review Focus 2); Turnstile en false → 403 y nada guardado; 5 envíos previos → 429; `ficha.ruc = '80012345-6'` → 201 y `fichas.datos` no contiene `ruc` (Review Focus 1); logo con bytes al azar declarado `image/png` → 400 con campo `logo` y R2 y D1 vacíos (Review Focus 3); sin `frase` → 400 con campo `frase`; red con clave `myspace` → 400 con campo `redes`; dos `ficha.fotos` y un archivo → 400 con campo `fotos`; la respuesta 201 no contiene ninguna clave privada ni el RUC.
- [x] **Step 2:** Fallan.
- [x] **Step 3:** Implementar. La función que lee el formulario y la que arma la respuesta van separadas y chicas.
- [x] **Step 4:** Pasan.
- [x] **Step 5:** Commit "POST de solicitudes: Turnstile, límite por IP, validación, imágenes y guardado".

### Task 7: La Function y la guía de Cloudflare

**Files:**
- Create: `functions/api/solicitudes.ts`, `functions/tsconfig.json` (si hace falta para que `astro check` no la mire o la mire bien)
- Modify: `docs/cloudflare-alta.md` (sección nueva: R2, Turnstile, variables), `ROADMAP.md` (EP-014 y EP-015 hechos; "Estado actual" al día), `README.md` si menciona las Functions

**Interfaces:**
- Consumes: `recibirSolicitud`, `Dependencias`.
- Produces: `export const onRequestPost = (ctx: { request: Request; env: Entorno }) => recibirSolicitud(ctx.request, …)` con `interface Entorno { DB?: BaseD1; IMAGENES?: CajaR2; IMAGENES_URL?: string; TURNSTILE_SECRET?: string; SAL_IP?: string }`. `verificarTurnstile` hace `POST https://challenges.cloudflare.com/turnstile/v0/siteverify` con `secret`, `response` y `remoteip` en un `FormData` y devuelve `json.success === true`; sin `TURNSTILE_SECRET` devuelve false. Sin `SAL_IP`, 503 `sin-base` (nunca guardar hashes sin sal).

- [x] **Step 1:** Escribir la Function.
- [x] **Step 2:** Comprobar que compila para Workers sin tocar Cloudflare: `pnpm wrangler pages functions build --outdir /tmp/claude-1000/s/660561314008/scratchpad/fn-build 2>&1 | tail -5` → sin errores. Si el bundle trae `astro` entero por `astro/zod`, anotarlo en el reporte (no cambiar el import en este plan).
- [x] **Step 3:** `docs/cloudflare-alta.md`, sección "4. Recibir fichas (fase 1)": crear el bucket R2 `elegipyme-imagenes` con dominio propio, el widget de Turnstile (clave pública para el formulario, secreta como `TURNSTILE_SECRET`), `IMAGENES_URL`, `SAL_IP` (texto al azar largo) y los bindings `DB` e `IMAGENES` en el proyecto de Pages; aplicar la migración 0002 con `pnpm wrangler d1 migrations apply elegipyme --remote`. Lenguaje para alguien que no usó Cloudflare.
- [x] **Step 4:** ROADMAP: tildar EP-014 y EP-015, "Estado actual" al 2026-12-17.
- [x] **Step 5:** Cadena completa con build y `validate:build`.
- [x] **Step 6:** Commit "Function de solicitudes y guía para R2, Turnstile y variables".

---

## Revisión final (2026-12-17)

Revisor aparte sobre `main..fase-1a-solicitudes`, más un hallazgo propio. Todo arreglado con prueba:

- **`process.env` en el Worker**: la Function llegaba a `config.ts` por `limpieza.ts`. En Cloudflare, sin `nodejs_compat`, cada pedido daba 500. `MENSAJE_WHATSAPP` pasó a `src/lib/mensaje.ts`; `tests/function-sin-config.test.ts` frena si vuelve.
- **Turnstile antes de leer el cuerpo**: el token viaja en el encabezado `cf-turnstile-response` (el formulario de 1B lo manda ahí).
- **Tope del pedido**: 40 MB (`MAX_BYTES_PEDIDO`), por `content-length` y contando mientras se lee → 413. Los archivos de más de 10 MB no se leen.
- **Límite por IP**: el envío se anota apenas pasa Turnstile y después se cuenta; los rechazados también cuentan.
- **Fotos vacías** (campo sin elegir) se ignoran.
- **`portada` y `detras.foto`** se descartan mientras no se suban por este endpoint.
- **Huérfanos en R2**: los chequeos se calculan antes de subir; si falla una subida o el guardado, se borra todo lo subido (`CajaR2.delete`).
