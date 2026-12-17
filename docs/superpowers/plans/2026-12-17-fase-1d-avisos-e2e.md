# Fase 1D: avisos por email y E2E. Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que el dueño se entere de cada alta y la pyme reciba "recibida", "corrección" y "aprobada" por email (EP-019), y que el alta y el panel tengan pruebas de punta a punta a 360 px (EP-020).

**Architecture:** Plantillas puras en `src/lib/alta/avisos/` (texto + HTML escapado), un envío a la API de Resend con `fetch` que nunca tira error, y dos enganches: `recibirSolicitud` llama a `avisar` después de guardar y la Function del panel avisa después de aprobar o pedir corrección. Todo en `waitUntil`: un email que falla no frena ni el alta ni la acción. Las E2E corren con Playwright contra `wrangler pages dev` con D1 y R2 locales y las claves de prueba de Turnstile.

**Tech Stack:** Cloudflare Pages Functions, Resend (`POST https://api.resend.com/emails`), vitest, `@playwright/test`.

**Spec:** `docs/superpowers/specs/2026-12-16-alta-de-pymes-design.md` §6 (Avisos) y §7 (Pruebas).

## Global Constraints

- Voseo, texto corto. Nada de relleno: un dato que falta no aparece (ni "—" ni "Sin datos").
- Palabras prohibidas: soluciones, calidad, innovación, pasión, a tu medida, líderes, comprometidos, verificado, garantizado, "lo más buscado".
- Datos privados (RUC, cédula, razón social, contacto) **solo** en el email al dueño. Nunca en el de la pyme salvo su propio nombre de contacto en el saludo.
- Sin `RESEND_API_KEY`, `AVISOS_DE` o el destinatario, no se manda nada y no hay error (igual que el resto de la fase 1).
- Variables: `RESEND_API_KEY` (secreta), `AVISOS_DE` (ej. `Elegí Pyme <avisos@elegipyme.org>`), `AVISOS_DUENIO` (email del dueño).
- Sin dependencias nuevas de producción. `@playwright/test` solo como devDependency.
- Ningún atajo de acceso en el código de producción para las pruebas.

## Review Focus

1. Un nombre de negocio con `<script>` o `&` en el HTML del email: tiene que salir escapado.
2. Resend responde 4xx/5xx o la red falla: la solicitud igual responde 201 y la acción del panel igual responde 200.
3. Una pyme sin `contactoEmail`: no se intenta mandarle nada (el del dueño sí sale).
4. Aprobar dos veces (doble toque): un solo email "aprobada".
5. Corrección con motivo "Otro": el email lleva solo la nota, sin la palabra "Otro".

---

### Task 1: plantillas

**Files:** Create `src/lib/alta/avisos/plantillas.ts`, `tests/avisos-plantillas.test.ts`.

**Interfaces:**
- Produces: `type Email = { asunto: string; texto: string; html: string }`; `emailNueva(d: {id, datos, privado, chequeos}, sitio): Email` (al dueño: nombre, rubro, ciudad, contacto y documento, textos de chequeos con `textosChequeos`, link `<sitio.url>/admin#ficha=<id>`); `emailRecibida(d: {datos, privado}, sitio): Email` (copia de los datos públicos y "Te avisamos cuando esté revisada", sin plazo); `emailCorreccion(d: {datos, privado, motivo?, nota?}, sitio): Email` (motivo y nota con la misma regla que `mensajeParaPyme`; cómo corregir: responder el email o escribir por WhatsApp); `emailAprobada(d: {datos, privado, slug}, sitio): Email` (link a la ficha, link al cartel con QR `/<slug>/cartel`, y "Le podés sumar" con lo que falta de: fotos, horario, descripción, productos, redes).
- El HTML es mínimo (párrafos y links, sin estilos de color) y todo dato pasa por `esc`.

- [ ] Tests: asunto y saludo de cada uno; escape de `<script>`; motivo "Otro" no aparece; el de la pyme no trae RUC/cédula/razón social; aprobada sin fotos dice "fotos" en "Le podés sumar" y con todo completo no trae esa sección; ninguna palabra prohibida en los cuatro.
- [ ] Implementar, correr, commit "Avisos: plantillas de los cuatro emails".

### Task 2: envío por Resend

**Files:** Create `src/lib/alta/avisos/resend.ts`, `tests/avisos-resend.test.ts`.

**Interfaces:**
- Produces: `interface EntornoAvisos { RESEND_API_KEY?: string; AVISOS_DE?: string; AVISOS_DUENIO?: string }`; `enviarEmail(env, para: string | undefined, email: Email, f = fetch): Promise<'enviado' | 'sin-config' | 'fallo'>`. POST con `Authorization: Bearer`, cuerpo `{from, to: [para], subject, text, html}`. Nunca tira: captura y devuelve `'fallo'` (con `console.error` sin datos personales: solo el status).

- [ ] Tests con `fetch` falso: sin clave → `sin-config` y no llama; sin `para` → `sin-config`; 200 → `enviado` con el cuerpo correcto; 422 → `fallo`; `fetch` que tira → `fallo`.
- [ ] Implementar, commit "Avisos: envío por Resend".

### Task 3: enganches

**Files:** Modify `src/lib/alta/recibir.ts` (dep opcional `avisar?: (a: AvisoNuevo) => Promise<void>` llamada después de guardar, sin esperar el resultado para responder si viene `esperar`), `functions/api/solicitudes.ts`, `functions/api/admin/fichas/[id].ts`; Create `src/lib/alta/avisos/index.ts` (`avisarNueva(env, sitio, a)`, `avisarAccion(env, sitio, ficha, accion, motivo?, nota?)`). Tests en `tests/alta-recibir.test.ts` y `tests/avisos-enganches.test.ts`.

**Interfaces:**
- `AvisoNuevo = { id: string; datos: Ficha; privado: Privado; chequeos: Chequeos }`.
- `avisarAccion` manda "aprobada" en `aprobar` / `aprobar-socia`, "corrección" en `correccion`; nada en el resto (rechazar no avisa por email: lo decidís vos con "Escribirle").
- Las Functions usan `waitUntil` y el `sitio` sale de `SITE_URL`/`SITE_NAME` de `src/config.ts`.

- [ ] Tests: alta guardada llama a `avisar` una vez con id, datos y privado; alta rechazada (400/403/429) no llama; un `avisar` que tira no cambia el 201. `avisarAccion` con `rechazar` no manda nada; con `correccion` manda a `contactoEmail`; sin `contactoEmail` no llama a `fetch`.
- [ ] En la Function del panel, avisar solo si la acción cambió la ficha (el mismo `ok` que hoy decide `publicar`; doble aprobación → la segunda da 409 y no avisa).
- [ ] Commit "Avisos: email al dueño y a la pyme".

### Task 4: E2E

**Files:** `package.json` (devDependency `@playwright/test`, script `test:e2e`), `playwright.config.ts`, `e2e/alta.e2e.ts`, `e2e/panel.e2e.ts`, `e2e/apoyo/` (logo y foto de prueba chiquitos, servidor), `.github/workflows/ci.yml` (job `e2e` aparte).

- El servidor de prueba: `pnpm build` con `PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA`, migraciones locales en una carpeta temporal y `wrangler pages dev dist` con `TURNSTILE_SECRET=1x0000000000000000000000000000000AA`, `SAL_IP`, `IMAGENES_URL` y R2 local (`webServer` de Playwright).
- Viewport 360 × 780 en todas.
- `alta.e2e.ts`: (1) alta completa hasta "Recibimos tu ficha" y la fila aparece en D1 local; (2) borrador: completar el paso 1, recargar, "Seguir donde quedé" recupera los datos; (3) errores: enviar sin los obligatorios muestra el error al lado del campo y lleva el foco; (4) nada se desborda a 360 (`scrollWidth === 360`).
- `panel.e2e.ts`: el API se reemplaza con `page.route` (el JWT de Access no se puede firmar en local sin un atajo, y no se agrega ninguno): cola → abrir → Aprobar manda `{accion:'aprobar'}` → la revisión se recarga; "Pedir corrección" manda motivo y nota; un 409 muestra el error en el aviso; "Escribirle" arma el `wa.me`.
- [ ] Correr local (con `LD_LIBRARY_PATH` si falta libasound en WSL; en CI `playwright install --with-deps chromium`).
- [ ] Commit "E2E: alta y panel a 360 px".

### Task 5: cierre

- [ ] `docs/cloudflare-alta.md` §8 Resend: cuenta gratis, verificar el dominio (registros DNS en Cloudflare), API key, `RESEND_API_KEY`, `AVISOS_DE`, `AVISOS_DUENIO`. Sacar Resend de "Pendiente".
- [ ] `ROADMAP.md` EP-019 y EP-020; `docs/decisiones.md` D-028+ con los Rulings; README (`pnpm test:e2e`).
- [ ] Cadena completa + `wrangler pages functions build` + `pnpm test:e2e`. Commit "Fase 1D: avisos y E2E; EP-019 y EP-020".
