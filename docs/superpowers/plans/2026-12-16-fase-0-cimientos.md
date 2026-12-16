# Fase 0 · Cimientos: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El sitio deja la planilla CSV y se construye desde D1 (solo fichas aprobadas, solo campos públicos) con el esquema nuevo de la ficha, sin cambiar todavía cómo se ven las páginas.

**Architecture:** Un módulo `src/lib/ficha/` es el contrato único: limpieza, esquema público, esquema privado y la "vista" que las páginas actuales ya saben mostrar. El build lee D1 por su API REST con un token de solo lectura; sin configuración de D1 usa `src/data/fichas-ejemplo.json` (el CSV de ejemplo convertido una vez); con configuración y error, el build falla. Las tablas `fichas`, `privados` y `eventos` nacen en una migración SQL que se prueba con `node:sqlite`.

**Tech Stack:** Astro 7 (Content Layer), `astro/zod`, Vitest 5, Cloudflare D1 (API REST), Wrangler (solo migraciones), `node:sqlite` en pruebas.

**Spec:** `docs/superpowers/specs/2026-12-16-alta-de-pymes-design.md` (secciones 3 y 7). Decisiones: `docs/decisiones.md`. Tickets: `ROADMAP.md` EP-002 a EP-006.

## Global Constraints

- Todo en español de Paraguay con voseo: nombres de funciones, variables, comentarios, mensajes de error y commits.
- Variables de entorno: se leen solo en `src/config.ts`.
- Dependencias nuevas con versión exacta, sin `^` en `dependencies` (como el resto de `package.json`).
- El build nunca lee la tabla `privados`: ninguna consulta del build la nombra.
- Datos privados nunca en `dist/`, en el índice del buscador ni en la analítica.
- Nada de relleno: un dato que falta queda `undefined`; nunca "—", "Sin datos" ni texto inventado, tampoco en la conversión del ejemplo.
- `src/lib/busqueda/campos.ts` no importa nada de Node.
- Colores solo por tokens; no se toca diseño en esta fase.
- Se trabaja en la rama `alta-de-pymes`. Commits en la rama; nada de push, merge a `main` ni deploy (con D1 vacía el build falla a propósito y queda publicado el sitio anterior; el pase a producción es después de la siembra, fase 3).
- Al cerrar cada ticket, marcarlo en `ROADMAP.md` (mover a "Hecho" con la fecha).

## Review Focus

1. **Una ficha aprobada cuyo `datos` no pasa el esquema** (el dueño la editó mal): el build falla y el error nombra el slug, no la saltea en silencio. → Tarea 5.
2. **Dos fichas aprobadas con el mismo slug, o un slug reservado** (`buscar`, `rubro`…): el build falla nombrando las fichas. → Tarea 5.
3. **D1 contesta HTTP 200 con `success: false`** o con `errors` no vacío: se trata como error, no como "cero fichas". → Tarea 5.
4. **Configuración a medias** (hay `D1_DATABASE_ID` pero falta el token): error claro que nombra la variable que falta; nunca cae al ejemplo. → Tarea 5.
5. **El WhatsApp de ventas es un fijo** (`021 …`): `solicitudSchema` lo rechaza con un mensaje que dice que tiene que ser un celular. → Tarea 2.

---

### Task 1: Limpieza compartida en `src/lib/ficha/limpieza.ts`

Mudanza sin cambio de comportamiento: lo que hoy limpia una fila del CSV pasa a servir para cualquier texto que cargue una pyme.

**Files:**
- Create: `src/lib/ficha/limpieza.ts`
- Modify: `src/lib/socio.ts` (importa de limpieza en vez de definir), `src/components/BotonWhatsApp.astro` (importa `urlWhatsApp` de limpieza)
- Test: `tests/ficha-limpieza.test.ts` (mover acá los casos de `parsearTelefono` y `suavizarMayusculas` que hoy están en `tests/socios.test.ts`)

**Interfaces:**
- Produces (todo `export` desde `src/lib/ficha/limpieza.ts`, mismas firmas y comportamiento que hoy en `socio.ts`):
  - `texto(v: string | undefined): string | undefined` (saca emojis, colapsa espacios, vacío → undefined)
  - `suavizarMayusculas(t: string | undefined): string | undefined`
  - `parsearTelefono(valor: string | undefined): Telefono | undefined`
  - `urlWhatsApp(numero: string, mensaje?: string): string`
  - `limpiarUrl(v: string | undefined): string | undefined` y `limpiarEmail(v: string | undefined): string | undefined` (hoy `url()` y `email()` privadas)
  - `telefonoSchema` y `type Telefono`

- [ ] **Step 1:** Mové a `tests/ficha-limpieza.test.ts` los `it` de teléfono y mayúsculas de `tests/socios.test.ts`, importando de `../src/lib/ficha/limpieza`. Sumá: `texto(' Hola 👋  pyme ')` → `'Hola pyme'`; `limpiarUrl('www.ejemplo.com.py')` da lo mismo que daba `url()` hoy (leé su cuerpo y fijá ese valor); `limpiarEmail('no es email')` → `undefined`.
- [ ] **Step 2:** `pnpm vitest run tests/ficha-limpieza.test.ts` → FAIL (módulo no existe).
- [ ] **Step 3:** Creá `limpieza.ts` moviendo el código; `socio.ts` y `BotonWhatsApp.astro` importan de ahí.
- [ ] **Step 4:** `pnpm test` → PASS todo (las pruebas viejas siguen verdes).
- [ ] **Step 5:** `git add -A src/lib tests src/components && git commit -m "Limpieza de datos en src/lib/ficha/limpieza.ts"`

### Task 2: Esquema de la ficha (EP-003)

**Files:**
- Create: `src/lib/ficha/esquema.ts`, `src/lib/ficha/campos-privados.json`
- Test: `tests/ficha-esquema.test.ts`

**Interfaces:**
- Consumes: `telefonoSchema`, `limpiarUrl` de Tarea 1; `RUBROS` de `src/data/rubros.ts`.
- Produces (desde `esquema.ts`):
  - `fichaSchema`: forma de lo que se guarda en `fichas.datos`. Valida formato y máximos; **todo opcional salvo `nombre` y `rubro`**. Es lo que acepta el build y lo que el dueño puede editar.
  - `solicitudSchema = fichaSchema.superRefine(...)`: además exige los obligatorios (O) del spec. Lo usan el formulario y `POST /api/solicitudes` (fase 1).
  - `fichaGuardadaSchema = z.object({ id: z.string(), slug, socia: z.boolean(), verificada: z.boolean(), nivel: z.enum(['lista','completa','destacable']).nullable(), datos: fichaSchema })`
  - `privadoSchema` y `type Privado`; `type Ficha`, `type FichaGuardada`.
  - `CAMPOS_PRIVADOS` (re-exporta las claves de `campos-privados.json`; `privadoSchema` usa exactamente esas claves).

Campos de `fichaSchema` (nombres exactos; máximos valen siempre, mínimos marcados "O" solo en `solicitudSchema`):

| Campo | Tipo | Reglas |
|---|---|---|
| `nombre` | string | 1 a 80 |
| `logo` | URL https | O |
| `frase` | string | O, máx. 90 |
| `rubro` | slug de `RUBROS` | siempre |
| `rubrosSecundarios` | slug[] | máx. 2, sin repetir `rubro` |
| `portada` | URL | |
| `productos` | string[] (cada uno ≤ 40) | O: 3 a 12; máx. 12 siempre |
| `descripcion` | string | O: 80 a 600; máx. 600 siempre |
| `fotos` | `{ url, pie? (≤ 80) }[]` | máx. 8 |
| `precios` | `{ que (≤ 60), desde: entero > 0 }[]` | máx. 5 |
| `masPedido` | string[] | máx. 3 |
| `catalogo` | URL | |
| `vendeA` | enum[] `consumidor, empresas, mayoristas, revendedores, estado` | O: al menos 1 |
| `busca` | string[] (≤ 60) | máx. 5 |
| `factura` | boolean | |
| `pedidoMinimo` | string ≤ 80 | |
| `capacidad` | enum `solo, 2-5, 6-20, mas-20` | |
| `whatsapp` | `telefonoSchema` | O y con `whatsapp` presente (celular) |
| `atencion` | enum[] `local, cita, envios, domicilio, online` | O: al menos 1 |
| `ciudad` | string | O |
| `barrio` | string | |
| `cobertura` | `{ tipo: enum ciudad, ciudades, central, pais; ciudades?: string[] }` | O; `ciudades` obligatorio y no vacío si `tipo === 'ciudades'` |
| `envio` | enum[] `no, propio, encomienda, retiro` | |
| `horarios` | `Partial<Record<'lu'\|'ma'\|'mi'\|'ju'\|'vi'\|'sa'\|'do', { abre: 'HH:MM', cierra: 'HH:MM' }[]>>` | `abre < cierra` |
| `pagos` | enum[] `efectivo, transferencia, tarjeta, qr, billetera` | |
| `comoPedir` | string[] | máx. 3 |
| `entrega` | string ≤ 80 | |
| `desde` | entero | 1900 a año actual |
| `detras` | `{ nombre (≤ 40), foto?: URL }` | |
| `preguntas` | `{ p (≤ 120), r (≤ 400) }[]` | máx. 4 |
| `certificaciones` | string[] | máx. 5 |
| `direccion` | `{ texto, referencia?, lat?, lng? }` | |
| `redes` | igual que hoy (`{ clave, nombre, url }[]`) | |
| `web` | URL | |
| `fijo` | `telefonoSchema` | |
| `emailPublico` | email | |

`campos-privados.json` (array de claves de `privadoSchema`): `["contactoNombre","contactoCargo","contactoWhatsapp","contactoEmail","ruc","cedula","razonSocial","esSocia","numeroSocia","comoSeEntero","aceptaDatosReales","aceptaPublicacion"]`. Reglas de `privadoSchema`: `contactoCargo` enum `dueno, socio, encargado, familiar`; `ruc` **o** `cedula` obligatorio (D-008); `esSocia` enum `si, no, quiero`; las dos casillas `z.literal(true)`.

- [ ] **Step 1: Pruebas.** En `tests/ficha-esquema.test.ts` armá `solicitudValida` (objeto completo con los O) y probá:
  - `solicitudSchema.safeParse(solicitudValida).success === true`
  - sin `logo` → falla con issue en `['logo']`
  - `frase` de 91 caracteres → falla en `['frase']`
  - `productos` con 2 → falla; con 13 → falla también en `fichaSchema`
  - `descripcion` de 79 → falla en `solicitudSchema` pero **pasa** en `fichaSchema`
  - `vendeA: []` → falla
  - `whatsapp: parsearTelefono('021 123 456')` (fijo) → falla en `['whatsapp']` con mensaje que contiene `"celular"`
  - `cobertura: { tipo: 'ciudades' }` sin lista → falla
  - `horarios: { lu: [{ abre: '19:00', cierra: '06:00' }] }` → falla
  - `privadoSchema` sin `ruc` ni `cedula` → falla; con solo `cedula` → pasa; con `aceptaPublicacion: false` → falla
  - `Object.keys(privadoSchema.shape).sort()` igual a `[...CAMPOS_PRIVADOS].sort()`
  - ninguna clave de `CAMPOS_PRIVADOS` existe en `fichaSchema.shape`
- [ ] **Step 2:** `pnpm vitest run tests/ficha-esquema.test.ts` → FAIL.
- [ ] **Step 3:** Implementá `esquema.ts` y `campos-privados.json`. Mensajes de error en voseo y para gente común ("Tiene que ser un celular, como 0981 234 567").
- [ ] **Step 4:** `pnpm vitest run tests/ficha-esquema.test.ts` → PASS; `pnpm check` sin errores.
- [ ] **Step 5:** `git commit -m "Esquema de la ficha: público, solicitud y privado (EP-003)"`

### Task 3: Vista para las páginas y ejemplo convertido

Las páginas siguen mostrando lo mismo, pero ahora lo arman desde una `FichaGuardada`. El CSV de ejemplo se convierte una vez a `fichas-ejemplo.json` para que las pruebas del buscador (Ronmariel, Aromita, LPSoft…) sigan valiendo.

**Files:**
- Create: `src/lib/ficha/vista.ts`, `src/data/fichas-ejemplo.json`, `scripts/convertir-ejemplo.ts` (se borra en el paso 6)
- Modify: todos los `import … from '…/lib/socio'` (`src/pages/**`, `src/components/TarjetaSocio.astro`, `src/lib/busqueda/documento.ts`, `src/lib/datos.ts`), `src/pages/[slug]/index.astro` (sacar los bloques de `beneficio` y `fichaAsomipymes`), `tests/busqueda.test.ts`, `tests/azar.test.ts`, `tests/socios.test.ts` → renombrar a `tests/fichas-ejemplo.test.ts`
- Delete: `src/lib/socio.ts`, `src/lib/csv.ts`, `src/data/socios-ejemplo.csv`

**Interfaces:**
- Consumes: `fichaGuardadaSchema`, `type FichaGuardada` (Tarea 2).
- Produces (desde `vista.ts`):
  - `socioSchema` y `type Socio` (lo que hoy exporta `socio.ts`, **sin** `estado`, `destacada`, `beneficio`, `fichaAsomipymes`, `descripcionLarga`)
  - `aVista(f: FichaGuardada, anioActual: number): Socio` con este mapeo: `slug`, `nombre`, `rubro` directos; `especialidad ← frase`; `descripcion ← descripcion`; `servicios ← productos ?? []`; `telefono ← whatsapp`; `email ← emailPublico`; `ciudad`, `barrio`, `web`, `redes ?? []`, `logo`, `catalogo` directos; `foto ← portada`; `anios ← desde ? anioActual - desde : undefined` (si da 0, `undefined`); `fichaCompleta ← (descripcion?.length ?? 0) > 40 && whatsapp !== undefined`.

- [ ] **Step 1: Conversión.** `scripts/convertir-ejemplo.ts` (correr con `pnpm dlx tsx@4.21.0 scripts/convertir-ejemplo.ts`; no se suma como dependencia) lee el CSV con el `cargarFilas` actual y escribe `fichas-ejemplo.json`: un array de `FichaGuardada` con `id` = `ej-<slug>`, `slug` el mismo, `socia: true`, `verificada: false`, `nivel: null` y `datos` con el mapeo inverso (`frase ← especialidad`, `descripcion ← descripcionLarga ?? descripcion`, `productos ← servicios`, `whatsapp ← telefono`, `emailPublico ← email`, `portada ← foto`, `desde ← anios ? 2026 - anios : undefined`). Un valor que no pasa `fichaSchema` (frase de más de 90, descripción de más de 600, más de 12 productos) **se omite** y el script lo lista al final. Nunca se completa con texto inventado. Cada fila se valida con `fichaGuardadaSchema.parse`.
- [ ] **Step 2:** Corré el script. Esperado: 200 fichas en el JSON y la lista de valores omitidos. Si se omitieron productos de una ficha que nombra `tests/busqueda.test.ts`, anotalo para el paso 4.
- [ ] **Step 3: Pruebas.** `tests/fichas-ejemplo.test.ts`:
  - el JSON tiene 200 fichas y todas pasan `fichaGuardadaSchema`
  - slugs únicos y ninguno en `SLUGS_RESERVADOS`
  - ninguna ficha tiene una clave de `CAMPOS_PRIVADOS` en ningún nivel
  - `aVista` de una ficha con `desde: 2011` y `anioActual: 2026` da `anios: 15`; sin `desde`, `anios` es `undefined`; con `desde: 2026`, `undefined`
  - `aVista` nunca devuelve un string vacío ni `"—"` en ningún campo
  
  `busqueda.test.ts` y `azar.test.ts` arman los socios con `fichas.map((f) => aVista(f, 2026))` leyendo el JSON. Los casos de `cargarFilas`, `sePublica` y la descripción de relleno del CSV se borran: ya no existe esa entrada.
- [ ] **Step 4:** Cambiá los imports a `vista.ts`, borrá los bloques de `beneficio` y `fichaAsomipymes` de la ficha, y borrá `socio.ts`, `csv.ts`, el CSV y el script. `pnpm test` → PASS (las cuatro pruebas del buscador de `CLAUDE.md` incluidas; si alguna falla por productos omitidos, parate y reportalo, no aflojes el esquema).
- [ ] **Step 5:** `pnpm check && pnpm lint` → sin errores. `grep -rn "lib/socio\|parsearCsv\|socios-ejemplo" src tests scripts` → nada.
- [ ] **Step 6:** `git commit -m "Las páginas leen fichas: vista y ejemplo convertido; se va el CSV"`

### Task 4: Migraciones D1 (EP-004)

**Files:**
- Create: `migrations/0001_alta.sql`, `wrangler.toml`
- Modify: `package.json` (devDependency `wrangler` con versión exacta; script `"d1:migrar:local": "wrangler d1 migrations apply elegipyme --local"`)
- Test: `tests/migraciones.test.ts`

**Interfaces:**
- Produces: tablas que leen las tareas 5 y la fase 1.

```sql
CREATE TABLE fichas (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE,                 -- se asigna al aprobar
  estado TEXT NOT NULL DEFAULT 'recibida'
    CHECK (estado IN ('recibida', 'correccion', 'aprobada', 'rechazada')),
  socia INTEGER NOT NULL DEFAULT 0 CHECK (socia IN (0, 1)),
  verificada INTEGER NOT NULL DEFAULT 0 CHECK (verificada IN (0, 1)),
  nivel TEXT CHECK (nivel IN ('lista', 'completa', 'destacable')),
  datos TEXT NOT NULL CHECK (json_valid(datos)),
  creada TEXT NOT NULL DEFAULT (datetime('now')),
  actualizada TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (estado <> 'aprobada' OR slug IS NOT NULL)
);
CREATE INDEX fichas_por_estado ON fichas (estado, creada);
CREATE TABLE privados (
  ficha_id TEXT PRIMARY KEY REFERENCES fichas (id) ON DELETE CASCADE,
  datos TEXT NOT NULL CHECK (json_valid(datos))
);
CREATE TABLE eventos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ficha_id TEXT NOT NULL REFERENCES fichas (id) ON DELETE CASCADE,
  quien TEXT NOT NULL,
  accion TEXT NOT NULL,
  detalle TEXT CHECK (detalle IS NULL OR json_valid(detalle)),
  cuando TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX eventos_por_ficha ON eventos (ficha_id, cuando);
```

`wrangler.toml`: `name = "elegipyme"`, `pages_build_output_dir = "dist"`, un `[[d1_databases]]` con `binding = "DB"`, `database_name = "elegipyme"`, `database_id` vacío con comentario "lo completa el dueño (docs/cloudflare-alta.md)", `migrations_dir = "migrations"`.

- [ ] **Step 1: Pruebas** con `node:sqlite` (`new DatabaseSync(':memory:')`, `PRAGMA foreign_keys = ON`, aplicar el `.sql`):
  - insertar una ficha mínima → `estado` queda `'recibida'`
  - `estado = 'publicada'` → error de CHECK
  - `estado = 'aprobada'` con `slug` NULL → error
  - dos fichas con el mismo slug → error de UNIQUE
  - `datos = 'no es json'` → error
  - borrar la ficha borra su fila de `privados` y sus `eventos`
- [ ] **Step 2:** `pnpm vitest run tests/migraciones.test.ts` → FAIL (no existe el .sql).
- [ ] **Step 3:** Escribí `0001_alta.sql`, `wrangler.toml` y el script.
- [ ] **Step 4:** Prueba → PASS. `pnpm d1:migrar:local` → aplica sin error (crea `.wrangler/`; sumalo a `.gitignore`).
- [ ] **Step 5:** `git commit -m "Migración D1: fichas, privados y eventos (EP-004)"`

### Task 5: El build lee D1 (EP-002, EP-005)

**Files:**
- Create: `src/lib/ficha/d1.ts`, `src/lib/ficha/cargar.ts`, `docs/cloudflare-alta.md`
- Modify: `src/config.ts` (sumar `CF_ACCOUNT_ID`, `D1_DATABASE_ID`, `D1_TOKEN_LECTURA`; sacar `SHEET_CSV_URL`), `src/content.config.ts`, `src/pages/build-info.json.ts` (`fuente: 'd1' | 'ejemplo'`), `.env.example`, `README.md` (cómo se corre ahora)
- Delete: `src/lib/cargar.ts`
- Test: `tests/ficha-cargar.test.ts`

**Interfaces:**
- Consumes: `fichaGuardadaSchema` (T2), `aVista` (T3), `SLUGS_RESERVADOS`.
- Produces:
  - `consultarD1<T>(sql: string, params?: unknown[], cfg?: ConfigD1, f?: typeof fetch): Promise<T[]>` en `d1.ts`. POST a `https://api.cloudflare.com/client/v4/accounts/{cuenta}/d1/database/{base}/query` con `Authorization: Bearer {token}` y body `{ sql, params }`; devuelve `json.result[0].results`. Tira error si `!ok`, si `success !== true` o si `errors` no está vacío (el mensaje incluye el primer `errors[].message`).
  - `type ConfigD1 = { cuenta: string; base: string; token: string }` y `configD1(): ConfigD1 | undefined` (las tres vacías → `undefined`; alguna sí y otra no → `Error` que nombra las que faltan).
  - `SQL_PUBLICADAS = "SELECT id, slug, socia, verificada, nivel, datos FROM fichas WHERE estado = 'aprobada' ORDER BY slug"` (exportada para la prueba).
  - `cargarFichas(opciones?: { cfg?: ConfigD1 | null; f?: typeof fetch; ejemplo?: string }): Promise<{ fichas: FichaGuardada[]; fuente: 'd1' | 'ejemplo' }>` en `cargar.ts`. Con cfg: consulta, hace `JSON.parse(datos)`, pasa 0/1 a boolean y valida cada fila con `fichaGuardadaSchema`. Sin cfg: lee `src/data/fichas-ejemplo.json`. Se cachea una vez por build como hoy.
  - Reglas que frenan el build (tiran `Error`): una fila inválida (mensaje con el slug y el primer issue), slug repetido, slug reservado, cero fichas.

- [ ] **Step 1: Pruebas** (fetch falso, sin red):
  - sin las tres variables → `fuente: 'ejemplo'`, 200 fichas
  - con `D1_DATABASE_ID` y sin token → error que contiene `D1_TOKEN_LECTURA`
  - D1 contesta 2 filas válidas → 2 fichas, `fuente: 'd1'`, `socia` es boolean
  - el body enviado es exactamente `{ sql: SQL_PUBLICADAS, params: [] }`, y `SQL_PUBLICADAS` no contiene `privados`
  - HTTP 500 → error que contiene `500`
  - HTTP 200 con `{ success: false, errors: [{ message: 'no such table' }] }` → error que contiene `no such table`
  - fila con `datos` sin `rubro` → error que contiene su slug
  - dos filas con el mismo slug → error; una con slug `buscar` → error
  - cero filas → error que contiene `ninguna ficha`
- [ ] **Step 2:** `pnpm vitest run tests/ficha-cargar.test.ts` → FAIL.
- [ ] **Step 3:** Implementá `d1.ts` y `cargar.ts`. En `content.config.ts`, el loader se llama `fichas-d1`, usa `cargarFichas()` y guarda `aVista(f, new Date().getFullYear())` con el `socioSchema` de vista como schema de la colección (exportalo desde `vista.ts`). Borrá `src/lib/cargar.ts` y `SHEET_CSV_URL`. **`SIGNUP_FORM_URL` se queda** hasta la fase 1 (lo usa `/sumate`).
- [ ] **Step 4:** `pnpm test` → PASS. `pnpm build` sin variables de D1 → OK, log "200 fichas desde el ejemplo". `D1_DATABASE_ID=x pnpm build` → falla con el mensaje de configuración a medias.
- [ ] **Step 5: Paso a paso para el dueño** en `docs/cloudflare-alta.md` (EP-002), para alguien que nunca usó Cloudflare: crear la base D1 `elegipyme` y poner su id en `wrangler.toml`; aplicar migraciones con `wrangler d1 migrations apply elegipyme --remote`; crear un token de API con permiso **solo D1 lectura**; cargar `CF_ACCOUNT_ID`, `D1_DATABASE_ID` y `D1_TOKEN_LECTURA` en las variables de build de Pages. Dejar anotado, como pendiente de las fases siguientes y sin pasos todavía: bucket R2, Turnstile, Access para `/admin`, Deploy Hook y Resend. `.env.example` con las tres variables nuevas comentadas y sin `SHEET_CSV_URL`.
- [ ] **Step 6:** `git commit -m "El build lee las fichas aprobadas de D1 (EP-002, EP-005)"`

### Task 6: Ningún dato privado en `dist/` (EP-006) y cierre de fase

**Files:**
- Modify: `scripts/validate-build.mjs`, `ROADMAP.md`, `CLAUDE.md` (sección "Dónde está cada cosa": `src/lib/ficha/` en lugar de `socio.ts`; "Datos privados" pasa a nombrar la tabla `privados` y `campos-privados.json`)

**Interfaces:**
- Consumes: `src/lib/ficha/campos-privados.json` (lo lee el `.mjs` con `readFileSync` + `JSON.parse`).

- [ ] **Step 1:** En `validate-build.mjs`, una regla nueva: para cada archivo `.html`, `.json`, `.xml`, `.vcf` y `.txt` de `dist/`, buscar cada clave de `campos-privados.json` como `"clave"` (JSON) o `data-clave=` / `name="clave"` (HTML). Si aparece, error con archivo y clave, igual que las otras reglas.
- [ ] **Step 2: Probá que muerde:** `pnpm build`, agregá a mano `{"ruc":"1"}` en `dist/indice-busqueda.json`, `pnpm validate:build` → FAIL nombrando `ruc` y el archivo. Volvé a construir.
- [ ] **Step 3: Verificación completa:** `pnpm lint && pnpm lint:tokens && pnpm check && pnpm test && pnpm build && pnpm validate:build` → todo verde. Mirá la ficha de un socio del ejemplo a 360 px (`pnpm preview`) y confirmá que se ve igual que antes salvo los bloques de beneficio y de ficha en Asomipymes.
- [ ] **Step 4:** `ROADMAP.md`: EP-002 (parcial: D1 hecho, el resto queda en sus fases), EP-003 a EP-006 a "Hecho" con fecha; "Estado actual" y "Siguiente sesión" apuntan a la fase 1. `CLAUDE.md` actualizado.
- [ ] **Step 5:** `git commit -m "validate:build frena datos privados en dist (EP-006); cierre de fase 0"`
