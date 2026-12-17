# Fase 1C: panel del dueño `/admin` (EP-016 a EP-018)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El dueño entra a `/admin` (detrás de Cloudflare Access), ve la cola de solicitudes con filtros, revisa cada una (ficha al lado, datos privados y chequeos al otro) y la aprueba, la aprueba con sello, la marca verificada, pide corrección, la rechaza o la edita. Aprobar recompila el sitio con el Deploy Hook.

**Architecture:** La lógica pura (transiciones de estado, slug al aprobar, motivo de corrección, mensaje `wa.me`, validación antes de aprobar) vive en `src/lib/alta/panel/` y se prueba con vitest contra una D1 falsa (como `tests/` de la 1A). Las Functions `functions/api/admin/*` verifican el JWT de Access (no alcanza con que Access esté delante: una Function mal configurada quedaría abierta) y usan esa lógica. La página `/admin` es estática (`noindex`, fuera del sitemap) y una isla `src/islands/panel/` pide los datos a las Functions: el build nunca lee `privados`.

**Tech Stack:** Astro 7 estático, Pages Functions, D1, Zod 4 (`fichaSchema`), vitest, `jose` para el JWT de Access (dependencia nueva del proyecto, solo en Functions).

**Spec:** `docs/superpowers/specs/2026-12-16-alta-de-pymes-design.md` §5 (panel), §7 (arquitectura y errores). Decisiones: D-005 (editar desde el día uno), D-010 (sin plazo), D-011 (Socia y Verificada separadas).

**Rama:** `fase-1c-panel`, desde `fase-1b-formulario`.

## Global Constraints

- Voseo en todo; tokens; texto ≥ 12 px; AA; controles ≥ 44 px; mobile-first a 360 px (spec §5: "usable desde el celular").
- Toda Function de `/api/admin/*` rechaza con 401 si falta o no valida el JWT `Cf-Access-Jwt-Assertion` (firma con las claves de `https://<ACCESS_EQUIPO>.cloudflareaccess.com/cdn-cgi/access/certs`, `aud` = `ACCESS_AUD`, email en `ACCESS_EMAILS`). Sin esas variables, 503: nunca abierta.
- Datos privados: solo los devuelve `GET /api/admin/fichas/:id`; nunca entran al HTML compilado ni al build.
- `eventos`: cada acción deja una fila (`quien` = email del JWT, `accion`, `detalle` JSON).
- Antes de aprobar, `fichaSchema.parse(datos)`: una ficha rota no se aprueba (ROADMAP: frena todas las publicaciones).
- El slug se fija al aprobar con `slugificar(nombre)`; si choca con otro o con un reservado, se le suma la ciudad y después un número. Nunca cambia después de aprobada (carteles QR impresos); si hay que cambiarlo, va a `redirecciones.json` a mano.
- Sin nuevas palabras prohibidas; nada de relleno en el panel tampoco.

## Rulings (propuestas al dueño, van a `docs/decisiones.md` como D-023 en adelante)

1. **"Pendiente de publicar" no es un estado nuevo**: columna `publicar_pendiente INTEGER` (migración 0003). Se pone en 1 al aprobar o editar una publicada; la pone en 0 la respuesta OK del Deploy Hook. El filtro "Pendiente de publicar" la usa. Así el CHECK de `estado` no cambia.
2. **Editar** en el panel es un formulario simple de los campos de texto y listas (no el taller de logo ni fotos). Cambiar imágenes queda para después.
3. **Motivos de corrección** de lista: "El logo no se ve bien", "Faltan fotos o no son del negocio", "El WhatsApp no responde", "La descripción no dice qué vendés", "Otro" + nota libre.
4. **Rechazar** pide motivo (misma lista + "No es una pyme" y "Está repetida").

## Review Focus

1. JWT ausente, vencido, de otro `aud` o de un email fuera de la lista → 401, aunque Access esté mal puesto.
2. Aprobar dos veces seguidas (doble toque) → un solo evento y un solo Deploy Hook.
3. Slug que choca con una ficha existente o con `buscar`, `rubro`, etc. → slug distinto, nunca error del CHECK.
4. Deploy Hook caído o lento → la ficha queda aprobada y `publicar_pendiente = 1`; "Reintentar" lo vuelve a llamar.
5. `datos` que no pasa `fichaSchema` (ficha vieja o editada a mano) → no se aprueba y el panel dice qué campo.

---

### Task 1: migración 0003 y lógica de estados

**Files:** Create `migrations/0003_panel.sql`, `src/lib/alta/panel/estados.ts`, `tests/panel-estados.test.ts`.

**Interfaces:** Produces `type Accion = 'aprobar' | 'aprobar-socia' | 'verificar' | 'quitar-verificada' | 'correccion' | 'rechazar' | 'editar'`; `puede(estado: Estado, accion: Accion): boolean`; `MOTIVOS_CORRECCION`, `MOTIVOS_RECHAZO` (readonly arrays).

- [ ] Prueba: `puede('rechazada','aprobar')` es true (se puede reconsiderar); `puede('aprobada','correccion')` es false; `editar` vale en todo estado.
- [ ] `0003_panel.sql`: `ALTER TABLE fichas ADD COLUMN publicar_pendiente INTEGER NOT NULL DEFAULT 0 CHECK (publicar_pendiente IN (0,1));` e índice `(publicar_pendiente)`.
- [ ] Commit "Panel: estados y migración 0003".

### Task 2: slug al aprobar

**Files:** Create `src/lib/alta/panel/slug.ts`, `tests/panel-slug.test.ts`. **Consumes:** `slugificar` (`src/lib/texto.ts`), la lista de reservados que usa `src/lib/ficha/cargar.ts` (exportarla si no lo está).

- [ ] Pruebas: "Panadería Don Luis" libre → `panaderia-don-luis`; ocupado → `panaderia-don-luis-luque` (ciudad); ocupado también → `panaderia-don-luis-2`; nombre que da `buscar` → nunca `buscar`; nombre que da vacío → error claro.
- [ ] `slugLibre(nombre: string, ciudad: string | undefined, ocupados: Set<string>): string`.
- [ ] Commit.

### Task 3: Access en las Functions

**Files:** Create `src/lib/alta/panel/acceso.ts`, `tests/panel-acceso.test.ts`; `package.json` (+`jose`).

- [ ] Pruebas con un par de claves generado en la prueba y un JWKS falso: sin encabezado → 401; firma de otra clave → 401; `aud` distinto → 401; email fuera de `ACCESS_EMAILS` → 403; vencido → 401; válido → `{ email }`. Sin variables → 503.
- [ ] `verificarAcceso(request, env, traerJwks?): Promise<{ email: string } | Response>`.
- [ ] Commit.

### Task 4: API del panel

**Files:** Create `functions/api/admin/fichas.ts` (GET lista con `?estado=` y `?pendiente=1`), `functions/api/admin/fichas/[id].ts` (GET detalle con privados y chequeos; POST acción), `src/lib/alta/panel/acciones.ts`, `tests/panel-acciones.test.ts`.

- [ ] Pruebas contra la D1 falsa de la 1A: aprobar escribe `estado='aprobada'`, `slug`, `socia`, `publicar_pendiente=1`, un evento; doble aprobar → el segundo devuelve 409 sin evento nuevo (UPDATE … WHERE estado <> 'aprobada'); ficha que no pasa `fichaSchema` → 422 con los campos; correccion sin motivo → 400; editar valida con `fichaSchema` y guarda `actualizada`.
- [ ] `ejecutarAccion(db, id, accion, cuerpo, email): Promise<Resultado>`; las Functions solo llaman `verificarAcceso` y esto.
- [ ] Commit.

### Task 5: Deploy Hook y reintento

**Files:** Create `src/lib/alta/panel/publicar.ts`, `functions/api/admin/publicar.ts` (POST), `tests/panel-publicar.test.ts`. Env: `DEPLOY_HOOK_URL` (secreto).

- [ ] Pruebas: hook 200 → `publicar_pendiente=0` en todas las que estaban en 1; hook 500 o sin respuesta en 10 s → quedan en 1 y la respuesta dice "No se pudo publicar. Tocá Reintentar."; sin `DEPLOY_HOOK_URL` → quedan en 1, sin error 500.
- [ ] Aprobar llama a `publicar` al final (con `waitUntil`); el botón "Reintentar" llama a `POST /api/admin/publicar`.
- [ ] Commit.

### Task 6: página `/admin` e isla

**Files:** Create `src/pages/admin/index.astro` (`noindex`, fuera del sitemap, sin datos), `src/islands/panel/index.ts`, `src/islands/panel/revision.ts`, `src/lib/alta/panel/mensajes.ts` (wa.me armado), `tests/panel-mensajes.test.ts`; `scripts/validate-build.mjs` (la página `/admin` no trae claves privadas ni datos de fichas).

- [ ] Cola con filtros (Recibida · Pedí corrección · Aprobada · Rechazada · Pendiente de publicar), con nombre, rubro, fecha y chequeos en una línea.
- [ ] Revisión: a 360 px, vista previa arriba (reusa `vista-previa.ts` de la 1B), privados y chequeos abajo; en escritorio, al lado. Botones de la spec §5, "Escribirle" abre `wa.me` con el mensaje de `mensajes.ts`.
- [ ] Editar: formulario de campos de texto/listas, guarda con la acción `editar`.
- [ ] Captura a 360 px de cola y revisión.
- [ ] Commit.

### Task 7: cierre

- [ ] `docs/cloudflare-alta.md`: Access (aplicación sobre `/admin*` y `/api/admin/*`, `ACCESS_EQUIPO`, `ACCESS_AUD`, `ACCESS_EMAILS`), Deploy Hook (`DEPLOY_HOOK_URL`), migración 0003.
- [ ] `ROADMAP.md` EP-016 a EP-018; `docs/decisiones.md` D-023+ con los Rulings; README.
- [ ] Cadena completa, `wrangler pages functions build`, prueba local con `wrangler pages dev` y un JWT de prueba.
- [ ] Revisión de la rama, arreglos, commit "Fase 1C: panel hecho; EP-016 a EP-018".
