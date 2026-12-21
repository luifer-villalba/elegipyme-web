# Roadmap · Entre Pymes

La red donde las pymes paraguayas se encuentran entre sí: proveedor, cliente y aliado a un WhatsApp de distancia. Primero pyme a pyme, después el público general.

Prefijo de tickets: `EP-`. Rama de trabajo: `alta-de-pymes`.

> El commit lleva los tickets que se hicieron y un resumen.
> Antes de commitear: `pnpm lint && pnpm check && pnpm test` y `pnpm build && pnpm validate:build`.
> Decisiones del dueño: `docs/decisiones.md`. Diseño: `docs/superpowers/specs/2026-12-16-alta-de-pymes-design.md`. Maqueta: `design-audit/maquetas/`.

## Stack

- Astro (estático) + Tailwind 4, islas chicas en `src/islands/`
- Orama para el buscador (sinónimos + corrector), Satori + resvg para portadas
- Zod para el esquema de la ficha
- Cloudflare Pages + Functions + D1 + R2 + Turnstile + Access (D-012)
- Resend para emails
- Vitest + Playwright

---

## Estado actual

Actualizado: 2026-12-18.

En producción (`main`): fase 0 (fichas desde D1, o las de ejemplo sin D1), fase 2 adelantada (ficha por bloques), SEO y agentes IA (D-015, D-016) y la búsqueda al escribir (D-017).

En la rama `dev` (pasa a `main` cada 2 horas si todo da verde): fase 1A (EP-014, EP-015: `POST /api/solicitudes`), fase 1B (EP-010 a EP-013: el formulario `/sumate/cargar`) fase 1C (EP-016 a EP-018: el panel `/admin`) y **fase 1D (EP-019, EP-020: los emails de aviso y las pruebas E2E)**. Sin los recursos de Cloudflare, cada Function responde 503 y no guarda nada.

**Rediseño (D-043)**, en 8 partes: 1 base visual · 2 inicio y búsqueda "buscá de una" · 3 ficha nueva · 4 "Qué es Elegí Pyme" y fuentes para IA · 5 factura por defecto · 6 listados · 7 blog · 8 alta y panel. Después, modo oscuro. La **parte 1 está hecha en `dev`** (paleta, Bricolage Grotesque, componentes, rubros vivos y sin chequeos automáticos de diseño). Plan: `docs/superpowers/plans/2026-12-18-rediseno-parte-1-base.md`. La **parte 4 está hecha en `dev`** (19/12): página `/que-es` con preguntas, JSON-LD `AboutPage` + `FAQPage` + `Dataset`, y links desde el pie, el inicio, `/prensa` y `llms*.txt` (D-044, D-045). Plan: `docs/superpowers/plans/2026-12-19-rediseno-parte-4-que-es.md`. La **parte 6 está hecha en `dev`** (19/12): tarjetas con el color de su rubro, fila "Por ciudad" en el rubro, píldoras de rubro arriba en cada ciudad y grillas sobre gris (D-046, D-047). Plan: `docs/superpowers/plans/2026-12-19-rediseno-parte-6-listados.md`. La **parte 8 está hecha en `dev`** (19/12): alta con pasos en tarjetas, barra de avance, rubro elegido con anillo, opciones `.opcion` y festejo al enviar; `/sumate` con emojis y "Cómo sumarte" sobre beige; `/admin` con los componentes nuevos y sin fiesta (D-048). Factura queda para la parte 5, con `.opcion`. Plan: `docs/superpowers/plans/2026-12-19-rediseno-parte-8-alta-panel.md`. La **parte 5 está hecha en `dev`** (19/12): en el alta "Sí, doy factura" viene marcado; con "No", el paso 6 pide el motivo, que es privado y solo lo ve el panel; el inicio y `/prensa` dicen "Casi todas dan factura" recién con 10 pymes y el 80 % (D-049). Plan: `docs/superpowers/plans/2026-12-19-rediseno-parte-5-factura.md`. La **parte 7 está hecha en `dev`** (19/12, EP-104): blog con notas en Markdown en `src/content/blog/`, `/blog` y `/blog/<nota>` con JSON-LD `Blog` y `BlogPosting`, y link en el pie, sitemap y `llms.txt` solo si hay notas publicadas; los borradores nunca salen en producción (D-050). La primera nota queda en borrador hasta que el dueño la apruebe. Plan: `docs/superpowers/plans/2026-12-19-rediseno-parte-7-blog.md`. La **parte 9 está hecha en `dev`** (19/12, EP-105): modo oscuro desde `tokens.css` (al principio automático; desde D-052, EP-106, a elección con el botón del pie y arrancando en claro); test de contraste de los tokens en los dos modos y e2e que recorre las pantallas clave en oscuro y en claro (D-051). Todavía no está en `main`. Plan: `docs/superpowers/plans/2026-12-19-rediseno-parte-9-modo-oscuro.md`.

---

## Siguiente sesión

0. Rediseño: partes 1 (base visual), 2 (inicio y búsqueda) y 3 (ficha) hechas el 18/12, y la 4 ("Qué es Elegí Pyme"), la 5 (factura por defecto), la 6 (listados), la 7 (blog), la 8 (alta y panel) y la 9 (modo oscuro) el 19/12 (`REPORTE.md`). Las partes 1 a 9 ya están en `main` (las 3 a 9 se publicaron el 19/12). Espera al dueño: la frase de "quién lo hace" (D-045), confirmar D-049 (factura), D-050 (blog) y D-051 (modo oscuro), y leer la primera nota del blog para sacarle el `borrador`.
1. Hecho el 2026-12-19: R2, Turnstile, Access, el Deploy Hook, las variables y las migraciones, sobre `elegipyme-web.pages.dev` (`docs/cloudflare-alta.md`, secciones 6 y 7). Falta Resend (sección 8), que necesita un dominio propio.
2. El dueño confirma o cambia D-018 a D-041.
3. Probar `/admin` con Access de verdad (el login real no se probó en local).
4. Lo que queda de la fase 1: el link privado de "Seguir después" (EP-013, D-018).

---

## Fase 0 · Cimientos

Nada visible todavía.

- [x] EP-001 · Spec y decisiones del alta de pymes (aprobado el 2026-12-16)
- [ ] EP-002 · Recursos de Cloudflare: D1, R2, Turnstile, Access, Deploy Hook; Resend. Pasos en `docs/cloudflare-alta.md` (parcial: D1, R2 `elegipyme-imagenes` con dirección `r2.dev`, Turnstile, Access con código por email, Deploy Hook y variables hechos el 2026-12-19 sobre `elegipyme-web.pages.dev`; faltan Resend y un dominio propio para las imágenes, que esperan a que `elegipyme.org` esté en Cloudflare)
- [x] EP-003 · Esquema único de la ficha en `src/lib/ficha/` (público + privado + limpieza), reemplaza `src/lib/socio.ts` (hecho el 2026-12-16)
- [x] EP-004 · Migraciones D1: `fichas`, `privados`, `eventos` (hecho el 2026-12-16)
- [x] EP-005 · El build lee de D1 solo fichas publicadas; si D1 no responde, el build falla. Se va el CSV (hecho el 2026-12-16)
- [x] EP-006 · `validate:build`: ningún campo privado en `dist/` (hecho el 2026-12-16)

## Fase 2 · La ficha genial (adelantada, D-014)

Se hace antes de la fase 1, con cuatro fichas de muestra inventadas que nunca salen en producción. Plan: `docs/superpowers/plans/2026-12-16-fase-2-ficha-genial.md`.

Una ficha que den ganas de compartir.

- [x] EP-030 · Ficha nueva con los bloques A a F del spec; nada de relleno (hecho el 2026-12-16)
- [x] EP-031 · "Abierto ahora" desde los horarios (isla chica) (hecho el 2026-12-16)
- [x] EP-032 · "Llega a tu ciudad" desde la cobertura (hecho el 2026-12-16)
- [x] EP-033 · WhatsApp con el pedido ya escrito (elegir productos/precios) (hecho el 2026-12-16)
- [x] EP-034 · Bloque pyme a pyme: le vendo a, lo que busco, factura, pedido mínimo (2026-12-17: el cruce con otras pymes quedó con EP-060)
- [x] EP-035 · Marcas "Socia de Asomipymes" y "Verificada" (hecho el 2026-12-16)
- [x] EP-036 · Kit al aprobar: cartel con QR, imagen para Instagram y estado (Satori). Imágenes en `/<slug>/instagram.png` y `/<slug>/estado.png`, enlazadas desde el cartel y el email de aprobada (D-033).
- [x] EP-037 · Buscador con los campos nuevos; desempate por ficha más completa (D-009) (2026-12-17: lo más pedido, precios, certificaciones y rubros secundarios; lo que busca comprar no, va con EP-061)
- [x] EP-038 · JSON-LD LocalBusiness ampliado (horarios, pagos, área) (hecho el 2026-12-16)

## Fase 1 · Formulario y panel

Entran las primeras fichas reales.

- [x] EP-010 · `/sumate/cargar`: entrada y pasos 1 a 6 con la ficha armándose al lado (hecho el 2026-12-17; se ofrece en `/sumate` cuando está `PUBLIC_TURNSTILE_SITE_KEY`; la isla pesa 149 KB, 46 KB comprimida)
- [x] EP-011 · Taller de logo: recorte, fondo blanco, nitidez, tres tamaños, guía sin logo (hecho el 2026-12-17)
- [x] EP-012 · Fotos de trabajos: subida múltiple, achicar en el navegador, reordenar, pie (hecho el 2026-12-17)
- [ ] EP-013 · Borrador en el navegador + "Seguir después" por link privado (30 días) (parcial, 2026-12-17: el borrador, el logo y las fotos quedan en el navegador; el link privado se posterga, ver D-018)
- [x] EP-014 · Function `POST /api/solicitudes`: Turnstile, validación con el esquema, límite por IP, D1 + R2
- [x] EP-015 · Chequeos automáticos: duplicados, celular, logo, cruce con el padrón de socias
- [x] EP-016 · `/admin` detrás de Access: cola, filtros, revisión con vista previa
- [x] EP-017 · Acciones: aprobar, aprobar con sello, verificada, pedir corrección, rechazar, editar; tabla `eventos`
- [x] EP-018 · Aprobar dispara el Deploy Hook; "Pendiente de publicar" con reintento
- [x] EP-019 · Avisos por email (Resend): nueva al dueño; recibida, corrección y aprobada a la pyme (hecho el 2026-12-17; sin las variables no manda nada, ver `docs/cloudflare-alta.md` §8)
- [x] EP-020 · E2E a 360 px: alta completa, borrador, errores; aprobación en el panel (hecho el 2026-12-17: `pnpm test:e2e`, también en el CI)

Pendientes de la revisión de la fase 0 (entran en los tickets de arriba):

- ~~El formulario se arma en el navegador: si el servidor renderiza `name="ruc"`, `validate:build` frena (EP-010).~~ Hecho el 2026-12-17: los datos privados los dibuja la isla y `validate:build` frena si aparecen en el HTML.
- ~~Horarios que pasan la medianoche (18:00 a 02:00) (EP-010).~~ Hecho el 2026-12-17: el esquema acepta que cierre antes de abrir (cierra al día siguiente) y la fila dice "(del día siguiente)".
- ~~`redes[].clave` como lista cerrada de `REDES` (EP-014).~~ Hecho el 2026-12-17: la Function rechaza una red que no está en `REDES`.
- ~~El panel valida con `fichaSchema` antes de aprobar: una ficha rota frena todas las publicaciones (EP-017).~~ Hecho: el panel no aprueba una ficha que no pasa el esquema y dice qué campo (`tests/panel-acciones.test.ts`).
- ~~Pruebas: regla de privacidad de `validate:build` con un `dist/` de prueba; D1 con datos que no son JSON (EP-020).~~ Hecho: `tests/validate-build-privados.test.ts` y `tests/ficha-cargar.test.ts`.
- ~~Textos generales "pymes socias de Asomipymes" (inicio, rubros, buscar, pie): revisarlos cuando entren pymes no socias.~~ Hecho el 2026-12-21: los rubros cuentan cuántas son socias, como la volanta del inicio, y el pie dice "pymes de Paraguay".

## Fase 3 · Siembra silenciosa

No lanzar vacío (D-013).

- [ ] EP-050 · Formulario por invitación: link con código para socias y pymes invitadas
- [ ] EP-051 · Campaña a socias de Asomipymes (mensaje, guía en PDF, acompañamiento)
- [ ] EP-052 · Exportar "Quiero ser socia" para el gremio
- [ ] EP-053 · Meta: ~200 fichas aprobadas, al menos 60 % "Completa"

## Fase 4 · Red pyme a pyme

Lo que diferencia al sitio.

- [x] EP-060 · "Pymes que venden lo que esta pyme busca" en cada ficha (2026-12-17: hasta 3 por cosa buscada, solo coincidencias completas, D-034)
- [x] EP-061 · "Pymes que buscan lo que vendés" (página por producto buscado) (2026-12-17: una sola página `/compran` por ahora, D-035)
- [x] EP-062 · Filtros: vende a empresas, emite factura, por mayor, llega a mi ciudad (2026-12-17, D-036)
- [ ] EP-063 · Mapa de pymes por ciudad (en pausa, D-037)
- [x] EP-064 · Analítica sin datos personales: slug + servicio consultado (2026-12-17, D-038)

## Fase 5 · Lanzamiento y prensa

- [x] EP-080 · Contador público real: pymes, ciudades, rubros (2026-12-17, D-039)
- [x] EP-081 · `/prensa`: números reales, historia, kit para medios (2026-12-17, D-039; falta contacto para medios y capturas, del dueño)
- [ ] EP-082 · Abrir el formulario a todos; plan de picos de altas (cola, respuestas armadas) (prendido el 2026-12-19 en `elegipyme-web.pages.dev/sumate`, D-040 y `docs/abrir-el-alta.md`; falta la prueba de punta a punta del dueño: cargar una ficha, aprobarla en `/admin`, verla publicada y borrarla)
- [x] EP-083 · Campaña: stickers "Elegí Pyme" para vidrieras con QR a la ficha (2026-12-17, D-041)

## SEO y agentes IA (D-015, D-016)

Spec: `docs/superpowers/specs/2026-12-17-seo-y-agentes-ia-design.md`.

- [x] EP-090 · "Gratis para siempre, para cualquier pyme" en el inicio, `/sumate`, el pie y el JSON-LD del sitio (hecho el 2026-12-17)
- [x] EP-091 · `/datos/fichas.json` con licencia CC BY 4.0, fuente y fecha (hecho el 2026-12-17)
- [x] EP-092 · `/<ficha>.md` enlazado desde cada ficha (hecho el 2026-12-17)
- [x] EP-093 · `/llms.txt` y `/llms-full.txt` (hecho el 2026-12-17)
- [x] EP-094 · Páginas por ciudad y por rubro en ciudad (3 pymes o más), en el sitemap (hecho el 2026-12-17)
- [x] EP-095 · `robots.txt` que nombra a los robots de IA y apunta a `llms.txt` (hecho el 2026-12-17)
- [x] EP-096 · Controles en `validate:build` para los archivos nuevos y medición de descargas (hecho el 2026-12-17)
- [x] EP-104 · Blog: notas en Markdown, `/blog`, `/blog/<nota>` con JSON-LD `BlogPosting`, y pie, sitemap y `llms.txt` solo con notas publicadas (hecho el 2026-12-19, D-050; la primera nota espera el OK del dueño para salir del borrador)
- [x] EP-105 · Modo oscuro automático (`prefers-color-scheme`, sin interruptor): tokens oscuros en `tokens.css`, `--rubro-suave`, test de contraste en los dos modos y `e2e/oscuro.e2e.ts` (hecho el 2026-12-19, D-051; en `dev`, falta pasarlo a `main`)
- [x] EP-106 · Modo oscuro a elección: el sitio arranca en claro y el botón "🌙 Oscuro" del pie prende el oscuro, guardado en `localStorage.tema` (hecho el 2026-12-19, D-052; en `dev`)
- [x] EP-107 · Cualquiera carga una pyme; el dueño pide un cambio o la baja: "¿Es tu negocio?" en el alta (`esDueno`, privado), `/pedir-cambio` con el link en cada ficha, tabla `pedidos` (migración 0004) y sección "Pedidos de cambio o baja" en `/admin` (hecho el 2026-12-19, D-054; en `dev`; migración 0004 aplicada en la D1 real el 2026-12-19)
- [x] EP-108 · Terracota en lugar del violeta (claro y oscuro) e inicio versión B: buscador, 3 pasos y "Probá con" en el hero, 2 al azar y fila de 6 rubros (hecho el 2026-12-19, D-055; en `dev`)
- [x] EP-109 · Estilo A (inspirado en Too Good To Go) y sin emojis: fondo crema, titulares angostos, `.frase`, cintas, botones en píldora sin sombras, logos montados, tarjeta v2, inicio en 10 bloques y ficha en dos columnas con el contacto fijo (hecho el 2026-12-20, D-056 y D-057; en `dev`, sin revisión independiente por tarea)
- [x] EP-110 · Entre Pymes: nombre, dominio entrepymes.com.py por defecto, logo de la ronda, favicon e íconos (hecho el 2026-12-20, D-058; en `dev`)
- [ ] EP-111 · Conectar entrepymes.com.py (pasos del dueño en `docs/cloudflare-alta.md`)
- [ ] EP-112 · "Que te ayude tu IA a completar" en el formulario (D-060): hecho en `dev` (b03806a) el 2026-12-21. Falta que el dueño cargue el JSON de una prueba real (MAMIRU) y pasarlo a main.

## Después

- [ ] EP-100 · Edición propia por link al email (vence en 1 día; vuelve a la cola)
- [ ] EP-101 · Varios aprobadores con Access
- [ ] EP-102 · WhatsApp por API de Meta para avisos
- [ ] EP-103 · "Contalo con tus palabras": IA que ordena la descripción, con antes/después visible

---

## Decisiones pendientes del dueño

- Texto exacto de "Verificada" y qué se chequea para darla.
- ¿Quién de Asomipymes recibe las pymes que marcaron "Quiero ser socia"?
- Dominio de email para Resend (`avisos@elegipyme.org`?).

---

## Done

- EP-000 · Directorio estático de socias desde CSV (#1)
- EP-000b · Rebrand "Directo a la pyme" (#2)
