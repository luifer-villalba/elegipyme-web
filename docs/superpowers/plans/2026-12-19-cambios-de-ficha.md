# Cambios de ficha y ficha en dos columnas: plan de implementación

> **Para agentes:** usá superpowers:subagent-driven-development (recomendado) o superpowers:executing-plans, tarea por tarea. Los pasos usan casillas (`- [ ]`).

**Objetivo:** el dueño de una pyme cambia su ficha con el mismo formulario del alta y el dueño del sitio acepta los cambios campo por campo en `/admin`. Además, en la computadora la ficha pasa a dos columnas (variante A) y suma la invitación "Completá tu ficha".

**Arquitectura:**
- Cada ficha publica sus datos públicos en `/<slug>/datos.json`. `/pedir-cambio` usa el formulario del alta en modo `cambio`, cargado con esos datos.
- `POST /api/cambios` guarda la propuesta en la tabla nueva `cambios` (migración 0005) y las imágenes nuevas en R2.
- En el panel, tres funciones puras comparan y aplican: `compararFichas`, `aplicarCambios` y `aplicarPrivados`.
- La parte B (tareas 9 y 10) no depende de la A. Solo comparte el link a `/pedir-cambio`.

**Tecnología:** Astro estático, Tailwind 4, Pages Functions, D1, R2, Zod, Vitest y Playwright.

**Spec:** `docs/superpowers/specs/2026-12-19-cambios-de-ficha-design.md`. Para la parte B: `.ux-review/ficha/review.md` y la maqueta en `/tmp/claude-1000/s/393531110579/scratchpad/ficha-art/index.html` (variante A). Si la maqueta ya no está, alcanza con lo que dice la tarea 9.

## Reglas generales

- El idioma es español de Paraguay con voseo, en textos, comentarios, commits y nombres ("Cambiá", "tenés").
- Los datos privados (`src/lib/ficha/campos-privados.json`) nunca van a `datos.json`, a `dist/` ni al HTML de la ficha. Solo el panel, detrás de Access, los ve.
- El slug nunca cambia por un pedido de cambio.
- La migración 0005 se escribe pero no se aplica a la D1 real: la aplica el dueño.
- Nada de relleno. La tarjeta "Completá tu ficha" le habla al dueño y no inventa datos de la pyme.
- El texto no dice "reciben más mensajes" ni nada que no esté en `docs/claims.md`.
- Los controles miden 44 px. Se prueba a 360 px de ancho. El JS va solo en islas.
- La cadena de controles completa es `pnpm lint && pnpm check && pnpm test && pnpm build && pnpm validate:build`. Las e2e corren con `LD_LIBRARY_PATH=$HOME/.cache/elegipyme-libs pnpm test:e2e`.
- Las salidas de prueba se leen con `tail` o `grep`.
- Cada tarea termina con un commit en `dev`, con las dos líneas de coautoría de la sesión.

## Qué revisar con más cuidado

1. **Un link de imagen que no es de la ficha.** Si en `ficha.logo` o en `ficha.fotos[].url` llega un link que no es de la ficha actual, se rechaza con 400. Lo prueba la tarea 4.
2. **Un valor vacío en un privado.** Un privado vacío quiere decir "sin cambio", no "borrar". `compararFichas` lo ignora y `aplicarPrivados` no lo toca (tarea 2).
3. **La ficha cambió entre el pedido y la revisión.** La comparación es contra la ficha de ahora. Si el campo ya tiene el valor propuesto, no aparece (tarea 2).
4. **Texto con HTML en el panel.** Un `<script>` en la descripción propuesta se muestra escapado (tarea 7).
5. **Volver a aplicar.** Un pedido `aplicado` o `rechazado` no se puede aplicar de nuevo: da 409 (tarea 6).

---

## Parte A: cambios de ficha

### Tarea 1: `/<slug>/datos.json`

**Archivos:**
- Crear: `src/pages/[slug]/datos.json.ts`
- Crear: `src/lib/cambios/publica.ts`
- Prueba: `tests/cambios-publica.test.ts`

**Interfaces:**
- Produce: `fichaPublica(socio: Socio): Ficha | undefined`. Devuelve `socio.ficha` sin claves privadas. Para una ficha de muestra devuelve `undefined`.
- Produce: la ruta `GET /<slug>/datos.json` (estática), solo para socios que no son de muestra.

- [ ] Prueba `fichaPublica`:
  - con una ficha de `src/data/fichas-ejemplo.json`, devuelve un objeto con `nombre` y sin ninguna clave de `CAMPOS_PRIVADOS`;
  - con un socio de muestra, devuelve `undefined`;
  - si a mano se le mete `razonSocial` a `socio.ficha`, no sale.
- [ ] Correla y mirá que falle.
- [ ] Implementá `fichaPublica`. Implementá la ruta con el mismo `getStaticPaths` que `src/pages/[slug]/index.astro`, sin las de muestra, y que devuelva `new Response(JSON.stringify(f), { headers: { 'content-type': 'application/json; charset=utf-8' } })`.
- [ ] `pnpm test -- cambios-publica` pasa. `pnpm build && pnpm validate:build` pasa y `ls dist/*/datos.json | head -3` muestra archivos.
- [ ] Commit: "Cambios: datos públicos de cada ficha en /<slug>/datos.json".

### Tarea 2: comparar y aplicar (lógica pura)

**Archivos:**
- Crear: `src/lib/cambios/comparar.ts`
- Crear: `src/lib/cambios/etiquetas.ts`
- Crear: `src/lib/cambios/desde-ficha.ts`
- Prueba: `tests/cambios-comparar.test.ts`

**Interfaces:**
- Produce: `type Decision = 'aceptado' | 'rechazado'`.
- Produce: `interface Diferencia { campo: string; etiqueta: string; antes?: unknown; despues?: unknown; contacto: boolean; privado: boolean }`.
- Produce: `CAMPOS_CONTACTO = ['whatsapp', 'telefono', 'emailPublico', 'contactoWhatsapp', 'contactoEmail'] as const`.
- Produce: `ETIQUETA_CAMPO: Record<string, string>`. Hay una etiqueta corta por cada clave de `fichaSchema` y por cada privado que se puede cambiar.
- Produce: `PRIVADOS_CAMBIABLES = ['contactoNombre', 'contactoWhatsapp', 'contactoEmail', 'razonSocial'] as const`.
- Produce: `compararFichas(actual: Ficha, propuesta: Ficha, privadosActuales: Partial<Privado>, privadosNuevos: Partial<Privado>): Diferencia[]`.
  - Compara clave por clave, con igualdad profunda.
  - Las listas (`fotos`, `productos`, `redes`, `horarios`, etc.) cuentan como un solo campo.
  - Una clave que está en `actual` y falta en `propuesta` es un cambio (se sacó).
  - Los privados nuevos vacíos o iguales a los actuales no aparecen.
- Produce: `aplicarCambios(actual: Ficha, propuesta: Ficha, decisiones: Record<string, Decision>): Ficha`. Toma de `propuesta` solo los campos `aceptado`. Si un campo aceptado falta en la propuesta, lo borra.
- Produce: `aplicarPrivados(actuales: Partial<Privado>, nuevos: Partial<Privado>, decisiones: Record<string, Decision>): Partial<Privado>`.
- Produce: `solicitudDesdeFicha(ficha: Ficha): { borrador: Borrador; logo?: string; fotos: { url: string; pie?: string }[] }`.
  - `borrador.ficha` es la ficha sin `logo`, `fotos` ni `portada`.
  - `borrador.pies` son los pies de las fotos.
  - `borrador.privado` va vacío y `borrador.paso` en 1.
  - `Borrador` sale de `src/lib/alta/formulario/borrador.ts`.

- [ ] Pruebas:
  - dos fichas iguales dan `[]`;
  - cambiar `descripcion` da una diferencia con `contacto: false` y la etiqueta en `ETIQUETA_CAMPO.descripcion`;
  - cambiar `whatsapp` da `contacto: true`;
  - sacar una foto de `fotos` da una sola diferencia, la de `fotos`;
  - un `contactoEmail` nuevo `''` no aparece, y uno distinto aparece con `privado: true` y `contacto: true`;
  - si el campo actual ya es igual a la propuesta, no aparece;
  - `aplicarCambios` con `{ descripcion: 'aceptado', whatsapp: 'rechazado' }` cambia solo `descripcion`;
  - `aplicarCambios` nunca toca una clave que no tiene decisión;
  - cada clave de `fichaSchema.shape` (o del objeto base si es un `ZodEffects`) tiene su entrada en `ETIQUETA_CAMPO`;
  - `solicitudDesdeFicha` con una ficha que tiene logo y 2 fotos con pie devuelve `logo`, 2 `fotos`, `borrador.pies` de largo 2 y `borrador.ficha` sin `logo` ni `fotos`.
- [ ] Correlas y mirá que fallen. Implementá. Correlas y mirá que pasen.
- [ ] Commit: "Cambios: comparar y aplicar campo por campo".

### Tarea 3: tabla `cambios` y acceso a D1

**Archivos:**
- Crear: `migrations/0005_cambios.sql`
- Crear: `src/lib/cambios/base.ts`
- Prueba: `tests/cambios-base.test.ts`. Revisá también que `tests/migraciones.test.ts` siga pasando, porque aplica todas las migraciones.

**Interfaces:**
- La tabla es esta:
  ```sql
  CREATE TABLE cambios (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL,
    propuesta TEXT NOT NULL CHECK (json_valid(propuesta) AND json_type(propuesta) = 'object'),
    privados TEXT CHECK (privados IS NULL OR json_valid(privados)),
    contacto TEXT NOT NULL,
    estado TEXT NOT NULL DEFAULT 'nuevo' CHECK (estado IN ('nuevo', 'aplicado', 'rechazado')),
    decisiones TEXT CHECK (decisiones IS NULL OR json_valid(decisiones)),
    ip_hash TEXT,
    creado TEXT NOT NULL DEFAULT (datetime('now')),
    resuelto TEXT
  );
  CREATE INDEX cambios_por_estado ON cambios (estado, creado);
  ```
  Arriba lleva un comentario igual al de la 0004, que diga que `contacto` y `privados` son privados y que el build no lee esta tabla.
- Produce:
  - `guardarCambio(db: BaseD1, c: { id: string; slug: string; propuesta: Ficha; privados?: Partial<Privado>; contacto: string; ipHash: string }): Promise<void>`;
  - `leerFichaPorSlug(db, slug): Promise<{ id: string; datos: Ficha; privados: Partial<Privado> } | undefined>`, solo para fichas `aprobada`;
  - `listarCambiosNuevos(db): Promise<FilaCambio[]>`, del más nuevo al más viejo;
  - `obtenerCambio(db, id): Promise<FilaCambio | undefined>`.
- `FilaCambio` es `{ id; slug; nombre; propuesta: Ficha; privados?: Partial<Privado>; contacto; estado; creado; actual: Ficha; privadosActuales: Partial<Privado>; fichaId }`. `nombre` y `actual` salen de `fichas` por slug, y `privadosActuales` sale de `privados`. Para ver cómo se guardan, mirá `src/lib/alta/base.ts`.

- [ ] Pruebas con `crearD1()` de `tests/apoyo/d1-sqlite.ts`:
  - se guardan dos cambios para el mismo slug y `listarCambiosNuevos` devuelve los dos, el más nuevo primero;
  - `leerFichaPorSlug` de una ficha `recibida` devuelve `undefined`;
  - `obtenerCambio` trae `actual` con los datos de `fichas`.
- [ ] Correlas, implementá y mirá que pasen. `pnpm test -- migraciones` pasa.
- [ ] Commit: "Cambios: migración 0005 y acceso a D1 (sin aplicar en la base real)".

### Tarea 4: `POST /api/cambios`

**Archivos:**
- Crear: `src/lib/cambios/recibir.ts` y `functions/api/cambios.ts`
- Modificar: `src/lib/alta/recibir.ts`. Hay que exportar `leerFormulario`, `revisar` y `extension` para no duplicarlos, o moverlos a `src/lib/alta/subida.ts` y que el alta los importe de ahí.
- Modificar: `src/lib/alta/avisos/index.ts` y `plantillas.ts`. Suman `avisarCambio(env, sitio, a: { id: string; slug: string; nombre: string; campos: number })` y `emailCambio`, siguiendo a `avisarNueva` y `emailNueva`. El asunto es `Cambio pedido: <nombre>` y el cuerpo lleva el link a `<sitio>/admin#cambio=<id>`.
- Prueba: `tests/cambios-recibir.test.ts`

**Interfaces:**
- El pedido es multipart:
  - `slug`;
  - `contacto`, que se valida con `limpiarContacto` de `src/lib/pedidos/esquema.ts` y, si falla, da el error `MSJ_CONTACTO`;
  - `ficha` (JSON), donde `ficha.logo` puede ser el link actual y `ficha.fotos` es una lista de `{ url?: string; pie?: string }`: con `url` es una foto que se queda, sin `url` es la próxima foto nueva de los archivos;
  - `privado` (JSON, solo con claves de `PRIVADOS_CAMBIABLES`);
  - los archivos `logo` (opcional) y `fotos` (las nuevas, en orden).
- Usa: `controlarEnvio` (Turnstile, límite por IP y hash) y `MAX_BYTES_PEDIDO` del alta (40 MiB), además de `solicitudSchema`, `privadoSchema.partial()` y `compararFichas`.
- Las imágenes nuevas van a R2 como `cambios/<id>/logo.<ext>` y `cambios/<id>/<n>.<ext>`. Si falla el guardado en D1, se borran de R2.
- Produce: `recibirCambio(pedido: Request, d: Dependencias & { avisar?: (a) => void }): Promise<Response>`. Responde `201 { ok: true, id }` o `400 { ok: false, errores }`. Responde `503` sin base o sin la tabla, igual que `recibirPedido`.
- Errores fijos:
  - `{ campo: 'slug', mensaje: 'No encontramos esa ficha.' }`;
  - `{ campo: 'formulario', mensaje: 'No cambiaste ningún dato.' }`;
  - `{ campo: 'logo', mensaje: 'Esa imagen no es de tu ficha. Subila de nuevo.' }` (lo mismo con `fotos.<n>`).

- [ ] Pruebas, siguiendo a `tests/pedidos-recibir.test.ts` y `tests/alta-recibir.test.ts`:
  - **201:** se cambia la descripción, queda en `cambios` con estado `nuevo` y `fichas.datos` no cambia;
  - **400 por ficha:** con una ficha `recibida`;
  - **400 por contacto:** sin contacto;
  - **400 sin cambios:** con la ficha igual a la actual;
  - **400 por imagen ajena:** con `ficha.logo` = `https://otro.sitio/x.png`;
  - **sin Turnstile:** con `verificarTurnstile` que devuelve `false`, se rechaza igual que en el alta;
  - **413:** pasado de tamaño;
  - **dos pedidos:** dos envíos para la misma ficha dejan 2 filas;
  - **privados:** un `privado.razonSocial` queda en `cambios.privados` y no en `propuesta`;
  - **foto nueva:** una foto nueva y una que se queda dan `propuesta.fotos` con el link viejo y uno `…/cambios/<id>/2.webp`.
- [ ] Correlas, implementá y mirá que pasen, junto con `pnpm test -- alta-recibir` (lo que se movió del alta).
- [ ] Commit: "Cambios: recibir pedidos de cambio con el formulario del alta".

### Tarea 5: el formulario del alta como componente

**Archivos:**
- Crear: `src/components/alta/Formulario.astro`, con todo el `<form>` y sus pasos de `src/pages/sumate/cargar.astro`.
- Modificar: `src/pages/sumate/cargar.astro` (queda la página y `<Formulario modo="alta" />`).
- Prueba: `e2e/alta.e2e.ts`, que no se toca y tiene que seguir pasando.

**Interfaces:**
- Produce: el componente `Formulario` con estas props:
  - `modo: 'alta' | 'cambio'`;
  - `nombreFicha?: string`;
  - `slug?: string`.
  Pone `data-modo={modo}` en la raíz. En modo `cambio`:
  - no muestra el bloque de `esDueno` ni el de "quiero ser socia";
  - muestra en el paso 6 el campo `contacto` (obligatorio), con la etiqueta "Tu WhatsApp o email, para avisarte" y `data-campo="contacto"`;
  - el titular dice "Cambiá los datos de <b>{nombreFicha}</b>" cuando el nombre se conoce en el build, y si no, "Cambiá los datos de <b>tu ficha</b>", que la isla completa;
  - los privados llevan la ayuda "Si no cambió, dejalo vacío".

- [ ] Mové el markup sin cambiar nada en modo `alta`. Compará `dist/sumate/cargar/index.html` antes y después con `diff`: solo pueden cambiar atributos `data-astro-*`.
- [ ] `pnpm build && LD_LIBRARY_PATH=$HOME/.cache/elegipyme-libs pnpm test:e2e -- alta` pasa.
- [ ] Commit: "Alta: el formulario pasa a un componente con modo alta o cambio".

### Tarea 6: el panel aplica los cambios (API)

**Archivos:**
- Crear: `src/lib/cambios/panel.ts`, `functions/api/admin/cambios.ts` y `functions/api/admin/cambios/[id].ts`
- Prueba: `tests/cambios-panel.test.ts`

**Interfaces:**
- Consume: `obtenerCambio`, `listarCambiosNuevos`, `compararFichas`, `aplicarCambios` y `aplicarPrivados`.
- Produce:
  - `GET /api/admin/cambios` devuelve `{ ok: true, cambios: (FilaCambio & { diferencias: Diferencia[] })[] }`. Si la tabla no existe, devuelve la lista vacía.
  - `POST /api/admin/cambios/<id>` recibe el cuerpo `{ decisiones: Record<string, Decision> }` y responde `200 { ok: true, estado }`. Pasa por `verificarAcceso`.
  - `aplicarPedidoCambio(db, id, decisiones, ahora: Date): Promise<{ estado: number; cuerpo: unknown }>`.
- Al aplicar, en un solo `db.batch`:
  - `fichas.datos = aplicarCambios(...)`;
  - `actualizada = ahora`;
  - `publicar_pendiente = 1`, solo si se aceptó algo de la ficha;
  - `privados` se actualiza con `aplicarPrivados`;
  - `cambios.estado` pasa a `aplicado`, o a `rechazado` si no se aceptó nada;
  - se guardan `decisiones` y `resuelto`.
- Cada campo que figura en `diferencias` necesita una decisión. Si falta alguna, da 400: "Elegí aceptar o rechazar cada cambio.". Si el pedido no está `nuevo`, da 409.
- Las imágenes rechazadas quedan en R2. Borrarlas queda fuera de alcance; anotalo en el reporte.

- [ ] Pruebas:
  - **parcial:** se acepta `descripcion` y se rechaza `whatsapp`; la ficha cambia solo en la descripción, con `publicar_pendiente = 1` y estado `aplicado`;
  - **todo rechazado:** estado `rechazado` y la ficha igual;
  - **dos veces:** aplicar de nuevo da 409;
  - **falta una decisión:** da 400;
  - **privados:** un `razonSocial` aceptado queda en `privados`;
  - **sin Access:** el GET da 401 o 403, igual que `tests/panel-acceso.test.ts`.
- [ ] Correlas, implementá y mirá que pasen.
- [ ] Commit: "Cambios: el panel acepta o rechaza cada campo".

### Tarea 7: "Cambios pedidos" en `/admin`

**Archivos:**
- Crear: `src/lib/cambios/vista-panel.ts` y `src/islands/panel/cambios.ts`
- Modificar: `src/pages/admin/index.astro` (la sección `data-cambios`, oculta hasta que haya pedidos, arriba de `data-pedidos`) y `src/islands/panel/index.ts` (cargarla; `#cambio=<id>` abre ese pedido)
- Prueba: `tests/cambios-vista-panel.test.ts`

**Interfaces:**
- Produce: `cambioHtml(c: FilaCambio & { diferencias: Diferencia[] }): string`. Arma una tarjeta por pedido:
  - el nombre de la pyme, la fecha y el contacto (con `linkContacto` de `src/lib/pedidos/vista-panel.ts`);
  - una fila por diferencia, con la etiqueta, "Antes" y "Ahora", y dos radios "Aceptar" y "Rechazar" con `name="d-<campo>"`;
  - los botones "Aceptar todo", "Rechazar todo" y "Aplicar".
- Las filas con `contacto: true` llevan la clase `border-coral` y el texto "Cambio de contacto: confirmalo antes". Si `actual.whatsapp` existe, suman el link "Escribir al número viejo" a `https://wa.me/<número de actual.whatsapp>`.
- Las imágenes se muestran como `<img>` chicas (64 px). Las listas van como una lista de texto. Todo texto se escapa con la función de escape que ya usa `src/lib/pedidos/vista-panel.ts`.
- La isla manda `POST /api/admin/cambios/<id>`, saca la tarjeta y muestra "Listo. Publicá para que se vea." o el error.

- [ ] Pruebas de `cambioHtml`:
  - con una descripción `<script>alert(1)</script>`, el HTML no contiene `<script>`;
  - un cambio de whatsapp trae "Escribir al número viejo" y el `wa.me` del número viejo;
  - hay un par de radios por diferencia.
- [ ] Correlas, implementá y mirá que pasen.
- [ ] En `e2e/panel.e2e.ts`, sumá un caso que siembre un cambio con el apoyo de e2e que ya existe, lo abra, acepte uno, rechace otro y aplique. Tiene que pasar.
- [ ] Commit: "Panel: sección Cambios pedidos".

### Tarea 8: `/pedir-cambio` con el formulario y cierre

**Archivos:**
- Modificar:
  - `src/pages/pedir-cambio.astro`: lleva `<Formulario modo="cambio" />` y el formulario simple actual en un contenedor `data-pedido-simple`, oculto;
  - `src/islands/formulario/index.ts`: el modo `cambio`;
  - `src/islands/pedido-cambio.ts`;
  - `src/lib/alta/formulario/guardado.ts`: suma `claveCambio(slug: string): string`, que devuelve `` `elegipyme:cambio:${slug}` ``; `guardarBorrador`, `leerBorrador` y `borrarBorrador` reciben `clave = CLAVE_BORRADOR` como último parámetro opcional;
  - `src/lib/alta/formulario/envio.ts`: suma `armarFormularioCambio(b: Borrador, slug: string, contacto: string, logo: string | Blob | undefined, fotos: ({ url: string } | Blob)[]): FormData` y `enviarCambio(f, form, token)`, que manda a `/api/cambios`;
  - `src/islands/formulario/logo.ts` y `fotos.ts`: aceptan imágenes que ya existen (por link) y devuelven por cada una el link o el blob.
- Modificar: `src/pages/[slug]/index.astro`. El link de abajo pasa a "¿Es tu negocio? Cambiá los datos de tu ficha" (hasta la tarea 10).
- Modificar:
  - `docs/decisiones.md`: D-057, con la fecha 19/12/2026, el resumen del spec y el motivo "la página de cambio era un mensaje libre; el dueño quiere aceptar por partes";
  - `ROADMAP.md`: EP-111 hecho;
  - `docs/cloudflare-alta.md`: aplicar la 0005 con `pnpm wrangler d1 migrations apply elegipyme --remote`;
  - `CLAUDE.md`: suma la línea `src/lib/cambios/` (cambios de ficha: datos.json, comparar, aplicar) en "Dónde está cada cosa".
- Prueba: `e2e/pedir-cambio.e2e.ts`

**Comportamiento del modo cambio en la isla:**
- Lee el `slug` de `?ficha=` y hace `fetch('/<slug>/datos.json')`. Con la respuesta arma el borrador con `solicitudDesdeFicha` y pinta los campos, el logo y las fotos que ya existen.
- Si `datos.json` da error o el slug no cumple `SLUG_PEDIDO`, o si la URL trae `motivo=baja`, esconde el formulario y muestra `data-pedido-simple`. Si el error es de lectura, suma el aviso "No pudimos cargar tu ficha. Contanos qué querés cambiar.". Con `motivo=baja`, el formulario simple viene con "baja" elegido.
- El borrador se guarda en `claveCambio(slug)`. Si ya hay uno guardado para ese slug, se ofrece "Seguir donde quedé".
- Las imágenes van en memoria (`cajaEnMemoria`), sin IndexedDB.
- El logo que ya existe cuenta como logo cargado.
- Antes de mandar, si `compararFichas(actual, propuesta, {}, privadosNuevos)` da `[]`, muestra "No cambiaste ningún dato." y no manda nada.
- Al terminar, muestra "Listo. Revisamos los cambios y te avisamos." y borra el borrador.
- Abajo del formulario va el link "¿Querés que saquemos tu ficha?", a `/pedir-cambio?ficha=<slug>&motivo=baja`.

- [ ] Pruebas unitarias en `tests/formulario-guardado.test.ts` y `tests/formulario-envio.test.ts`:
  - `claveCambio('racimo')` da `'elegipyme:cambio:racimo'`;
  - un borrador guardado en esa clave no aparece con la clave del alta;
  - `armarFormularioCambio` pone `ficha.logo` como link cuando el logo es un string y no agrega el archivo `logo`;
  - las fotos mezcladas dan `ficha.fotos` = `[{ url, pie? }, { pie? }]` y un solo archivo `fotos`.
- [ ] Pruebas e2e en `e2e/pedir-cambio.e2e.ts` (las de hoy se ajustan al flujo nuevo):
  - con `?ficha=<slug de ejemplo>`, el campo nombre trae el nombre de la ficha;
  - si se cambia la descripción y se llega a la revisión, se ve la descripción nueva;
  - el link de baja muestra el formulario simple con "baja" elegido;
  - con `?ficha=no-existe`, se ve el formulario simple con el aviso.
- [ ] La cadena completa de controles y `test:e2e` pasan. Revisá a mano, con una captura a 360 px y otra a 1280 px, que la página se ve bien.
- [ ] Commit: "Pedir cambio: el dueño edita su ficha con el formulario del alta (D-057, EP-111)".

## Parte B: la ficha en dos columnas (variante A)

### Tarea 9: dos columnas en la computadora (pasa al plan de estilo A)

**Archivos:**
- Crear: `src/components/ficha/ContactoLateral.astro`, con WhatsApp, Llamar, Cómo llegar y Contacto, usando la misma lógica y los mismos `data-evento` que `Cabecera.astro`.
- Modificar:
  - `src/pages/[slug]/index.astro`;
  - `src/components/ficha/Cabecera.astro`: los botones de contacto llevan `lg:hidden`; en `lg`, el logo queda al lado del nombre;
  - `e2e/oscuro.e2e.ts`, si sus selectores dependen del orden.

**Layout:**
- El `article` pasa de `max-w-3xl` a `max-w-[75rem]` (1200 px).
- Dentro va `<div class="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8 lg:items-start">`, con dos columnas:
  - a la izquierda, la columna principal: de QueOfrece a Confianza;
  - a la derecha, `<aside class="lg:sticky lg:top-5">`, que tiene `<ContactoLateral class="hidden lg:block" />` y la sección "Pasá el dato" más compacta: el QR de 120 px y los botones PNG y SVG debajo.
- En el celular, el `aside` queda después de la columna principal, así que el orden de hoy no cambia.
- "Otras pymes" va debajo de la grilla, a todo el ancho, con `lg:grid-cols-3`.
- La cabecera ocupa el ancho completo, arriba de la grilla.

- [ ] Mirá que `pnpm build && pnpm validate:build` pase: sin elementos vacíos ni secciones con solo el título.
- [ ] Sacá capturas a 1280 px de una ficha flaca (andres-giammarinaro, si está en los datos de ejemplo, o cualquiera con pocos campos) y de `muestra-panificados-dona-rosa`, y una a 360 px. Compará la de 1280 con la variante A de la maqueta y mirá que no haya scroll horizontal a 360.
- [ ] `test:e2e` pasa, incluida `oscuro`.
- [ ] Commit: "Ficha: dos columnas en la computadora, con contacto fijo a la derecha".

### Tarea 10: tarjeta "Completá tu ficha"

**Archivos:**
- Crear: `src/lib/ficha/completar.ts` y `src/components/ficha/CompletarFicha.astro`
- Modificar: `src/pages/[slug]/index.astro`
- Prueba: `tests/ficha-completar.test.ts`

**Interfaces:**
- Produce: `faltanClave(f: Ficha): ('fotos' | 'horario' | 'productos' | 'descripcion')[]`. Marca cada una de estas faltas:
  - `fotos` vacío o ausente;
  - sin `horarios`;
  - `productos` vacío o ausente;
  - `descripcion` ausente o con menos de 30 letras.
- La tarjeta se muestra si `!socio.muestra && pedidosAbiertos && faltanClave(socio.ficha).length > 0`. Va al final de la columna principal.
  - Título: `¿Es tu negocio? <b>Completá tu ficha</b>, es gratis`. Usa el estilo de titular con `<b>` (terracota con subrayado `sol`). Va como `h2` dentro de una tarjeta con `bg-accion-claro`.
  - Texto, armado solo con lo que falta, en este orden: "Sumá fotos, horario, lo que vendés y una descripción." Ejemplo: si solo faltan fotos y horario, "Sumá fotos y horario."
  - Botón principal: "Completar mi ficha", a `/pedir-cambio?ficha=<slug>`.
- Si no falta nada, queda la línea chica de la tarea 8.

- [ ] Pruebas:
  - una ficha completa da `[]`;
  - una ficha con `descripcion: 'Restaurante'` y sin fotos da `['fotos', 'horario', 'productos', 'descripcion']`, en ese orden (sin horario ni productos);
  - `textoCompletar(['fotos', 'horario'])` da `'Sumá fotos y horario.'`. Esta función vive en `completar.ts`.
- [ ] Correlas, implementá y mirá que pasen. Corré la cadena completa y `test:e2e`, y sacá capturas a 360 px y a 1280 px de una ficha flaca.
- [ ] Commit: "Ficha: invitación a completarla cuando faltan datos clave".
