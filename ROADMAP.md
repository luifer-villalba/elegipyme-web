# Roadmap · Elegí Pyme

La red donde las pymes paraguayas se encuentran entre sí: proveedor, cliente y aliado a un WhatsApp de distancia. Primero pyme a pyme, después el público general.

Prefijo de tickets: `EP-`. Rama de trabajo: `alta-de-pymes`.

> El commit lleva los tickets que se hicieron y un resumen.
> Antes de commitear: `pnpm lint && pnpm lint:tokens && pnpm check && pnpm test` y `pnpm build && pnpm validate:build`.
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

Actualizado: 2026-12-16.

En producción: directorio estático de ~200 socias de Asomipymes desde un CSV, con buscador, rubros, fichas con WhatsApp, QR y portadas. Rebrand "Directo a la pyme" mergeado (#2).

En la rama `alta-de-pymes` (sin mergear): **fase 0 terminada**. El CSV se fue: el build lee las fichas aprobadas de D1 y, sin D1, usa `src/data/fichas-ejemplo.json`. Esquema único en `src/lib/ficha/`, migraciones de D1 y `validate:build` frena datos privados. Nada visible cambió salvo que se fueron los bloques de beneficio y de ficha en Asomipymes.

En la rama `ficha-genial` (sin mergear): **fase 2 adelantada** (D-014). Ficha nueva por bloques, "abierto ahora", "llega a tu ciudad", pedido por WhatsApp, JSON-LD ampliado y cuatro fichas de muestra (`src/data/fichas-muestra.json`) que nunca salen en producción. `validate:build` frena secciones con el título y nada más.

---

## Siguiente sesión

1. El dueño revisa la rama `alta-de-pymes` y decide si se mergea (ojo: con D1 configurado y sin fichas aprobadas el build falla a propósito; mientras tanto, sin variables de D1, publica las de ejemplo).
2. Plan de la fase 1 (formulario y panel) con `superpowers:writing-plans`.
3. El dueño crea la base D1 siguiendo `docs/cloudflare-alta.md`. R2, Turnstile, Access, Deploy Hook y Resend se suman a esa guía en la fase 1.

---

## Fase 0 · Cimientos

Nada visible todavía.

- [x] EP-001 · Spec y decisiones del alta de pymes (aprobado el 2026-12-16)
- [ ] EP-002 · Recursos de Cloudflare: D1, R2, Turnstile, Access, Deploy Hook; Resend. Pasos en `docs/cloudflare-alta.md` (parcial, 2026-12-16: guía de D1 y `wrangler.toml` hechos; falta que el dueño la cree; el resto, en la fase 1)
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
- [ ] EP-034 · Bloque pyme a pyme: le vendo a, lo que busco, factura, pedido mínimo (parcial, 2026-12-16: el bloque está; falta el cruce con otras pymes, que va con EP-060)
- [x] EP-035 · Marcas "Socia de Asomipymes" y "Verificada" (hecho el 2026-12-16)
- [ ] EP-036 · Kit al aprobar: cartel con QR, imagen para Instagram y estado (Satori)
- [ ] EP-037 · Buscador con los campos nuevos; desempate por ficha más completa (D-009)
- [x] EP-038 · JSON-LD LocalBusiness ampliado (horarios, pagos, área) (hecho el 2026-12-16)

## Fase 1 · Formulario y panel

Entran las primeras fichas reales.

- [ ] EP-010 · `/sumate/cargar`: entrada y pasos 1 a 6 con la ficha armándose al lado
- [ ] EP-011 · Taller de logo: recorte, fondo blanco, nitidez, tres tamaños, guía sin logo
- [ ] EP-012 · Fotos de trabajos: subida múltiple, achicar en el navegador, reordenar, pie
- [ ] EP-013 · Borrador en el navegador + "Seguir después" por link privado (30 días)
- [ ] EP-014 · Function `POST /api/solicitudes`: Turnstile, validación con el esquema, límite por IP, D1 + R2
- [ ] EP-015 · Chequeos automáticos: duplicados, celular, logo, cruce con el padrón de socias
- [ ] EP-016 · `/admin` detrás de Access: cola, filtros, revisión con vista previa
- [ ] EP-017 · Acciones: aprobar, aprobar con sello, verificada, pedir corrección, rechazar, editar; tabla `eventos`
- [ ] EP-018 · Aprobar dispara el Deploy Hook; "Pendiente de publicar" con reintento
- [ ] EP-019 · Avisos por email (Resend): nueva al dueño; recibida, corrección y aprobada a la pyme
- [ ] EP-020 · E2E a 360 px: alta completa, borrador, errores; aprobación en el panel

Pendientes de la revisión de la fase 0 (entran en los tickets de arriba):

- El formulario se arma en el navegador: si el servidor renderiza `name="ruc"`, `validate:build` frena (EP-010).
- ~~Horarios que pasan la medianoche (18:00 a 02:00) (EP-010).~~ Hecho el 2026-12-17: el esquema acepta que cierre antes de abrir (cierra al día siguiente) y la fila dice "(del día siguiente)".
- `redes[].clave` como lista cerrada de `REDES` (EP-014).
- El panel valida con `fichaSchema` antes de aprobar: una ficha rota frena todas las publicaciones (EP-017). `actualizada` la pone la Function.
- Pruebas: regla de privacidad de `validate:build` con un `dist/` de prueba; D1 con datos que no son JSON (EP-020).
- Textos generales "pymes socias de Asomipymes" (inicio, rubros, buscar, pie): revisarlos cuando entren pymes no socias.

## Fase 3 · Siembra silenciosa

No lanzar vacío (D-013).

- [ ] EP-050 · Formulario por invitación: link con código para socias y pymes invitadas
- [ ] EP-051 · Campaña a socias de Asomipymes (mensaje, guía en PDF, acompañamiento)
- [ ] EP-052 · Exportar "Quiero ser socia" para el gremio
- [ ] EP-053 · Meta: ~200 fichas aprobadas, al menos 60 % "Completa"

## Fase 4 · Red pyme a pyme

Lo que diferencia al sitio.

- [ ] EP-060 · "Pymes que venden lo que esta pyme busca" en cada ficha
- [ ] EP-061 · "Pymes que buscan lo que vendés" (página por producto buscado)
- [ ] EP-062 · Filtros: vende a empresas, emite factura, por mayor, llega a mi ciudad
- [ ] EP-063 · Mapa de pymes por ciudad
- [ ] EP-064 · Analítica sin datos personales: slug + servicio consultado

## Fase 5 · Lanzamiento y prensa

- [ ] EP-080 · Contador público real: pymes, ciudades, rubros
- [ ] EP-081 · `/prensa`: números reales, historia, kit para medios (logos, capturas, contacto)
- [ ] EP-082 · Abrir el formulario a todos; plan de picos de altas (cola, respuestas armadas)
- [ ] EP-083 · Campaña: stickers "Elegí Pyme" para vidrieras con QR a la ficha

## SEO y agentes IA (D-015, D-016)

Spec: `docs/superpowers/specs/2026-12-17-seo-y-agentes-ia-design.md`.

- [x] EP-090 · "Gratis para siempre, para cualquier pyme" en el inicio, `/sumate`, el pie y el JSON-LD del sitio (hecho el 2026-12-17)
- [x] EP-091 · `/datos/fichas.json` con licencia CC BY 4.0, fuente y fecha (hecho el 2026-12-17)
- [x] EP-092 · `/<ficha>.md` enlazado desde cada ficha (hecho el 2026-12-17)
- [x] EP-093 · `/llms.txt` y `/llms-full.txt` (hecho el 2026-12-17)
- [x] EP-094 · Páginas por ciudad y por rubro en ciudad (3 pymes o más), en el sitemap (hecho el 2026-12-17)
- [x] EP-095 · `robots.txt` que nombra a los robots de IA y apunta a `llms.txt` (hecho el 2026-12-17)
- [x] EP-096 · Controles en `validate:build` para los archivos nuevos y medición de descargas (hecho el 2026-12-17)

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
