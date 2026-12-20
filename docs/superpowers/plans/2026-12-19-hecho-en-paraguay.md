# Plan: que se note que es de Paraguay

Pedido por el dueño el 19/12/2026: "falta decir que la app y las pymes son para uso paraguayo".
Aprobado por el dueño el 19/12/2026.

## Lo que ya está (no se toca)

- `lang="es-PY"` y `og:locale es_PY` en `Base.astro`.
- JSON-LD: `addressCountry: 'PY'` en cada ficha, `areaServed` con Paraguay, descripción del
  sitio "Directorio de pymes de Paraguay" (`src/lib/schema.ts`).
- `/que-es` y `llms.txt` ya lo dicen. Claim en `docs/claims.md` (D-044: solo pymes de Paraguay).
- Mapas, vCard y teléfonos ya asumen Paraguay (+595).

Lo que falta es que **una persona lo vea** sin entrar a `/que-es`: hoy el inicio, el título de la
pestaña, la descripción en Google y el pie solo hablan de Asomipymes.

## Reglas

- Una vez por pantalla, donde se lee primero; no repetirlo en cada sección.
- "Paraguay" o "paraguaya", nunca solo la bandera: emoji siempre con texto (D-043).
- Nada de "orgullo", "lo mejor de" ni adjetivos: el dato y listo (lista de prohibidas de CLAUDE.md).
- Cada lugar nuevo se suma a la fila del claim en `docs/claims.md`.

## T0. Pie nuevo (aprobado por el dueño el 19/12/2026)

En `Base.astro` (el `<footer>`), junto con el punto 4 de T1:

- Sale "Prensa" del pie. `/prensa` sigue y se linkea desde `/que-es` (si todavía no está).
- Dos grupos con rótulo: **Encontrá** (Buscar, Todos los rubros, Por ciudad, Lo que compran las
  pymes) y **Entre Pymes** (Qué es Entre Pymes, Blog, Datos abiertos). Por ciudad, Lo que compran y
  Blog siguen apareciendo solo si existen (`hayCiudades`, `hayCompras`, `hayBlog`).
- "Sumá tu pyme. Es gratis" pasa a botón amarillo `sol` (texto `tinta`) debajo del lema.
- La franja de abajo queda igual, más el ítem "🇵🇾 Hecho en Paraguay" de T1.
- En el celular: 2 columnas, alineadas a la izquierda. Probar a 360 px, claro y oscuro.
- e2e: el pie no tiene "Prensa", tiene los dos grupos y el botón lleva a `/sumate`.

## T1. Textos

1. **Volanta del inicio** (`volantaInicio`, `src/lib/contador.ts`): "200 pymes de Paraguay ·
   socias de Asomipymes" (y sus variantes cuando no todas son socias o ninguna). Ajustar sus tests.
2. **Título por defecto** (`Base.astro`): "Entre Pymes: pymes de Paraguay, escribiles directo".
3. **Descripción** (`SITE_DESCRIPTION`, `src/config.ts`): empezar con "Pymes de Paraguay:".
   Que siga entrando en ~155 caracteres.
4. **Pie** (`Base.astro:128`): "Las pymes de Paraguay, a un WhatsApp de distancia." y en la
   franja de abajo un ítem más: "🇵🇾 Hecho en Paraguay" (con el mismo estilo que los otros).
5. **Ficha**: la línea de ubicación ya dice la ciudad; en la meta description de la ficha
   sumar ", Paraguay" después de la ciudad. No cambia nada visible de la ficha.
6. **Sumá tu pyme** (`/sumate`): una línea en los requisitos: "Para pymes que venden o dan
   servicio en Paraguay." Si ya hay lista de requisitos, va ahí; si no, debajo del botón.
7. **Buscador sin resultados**: no tocar.

- Tests: unitarios de `volantaInicio`; e2e que el inicio y el pie muestran "Paraguay";
  `validate:build` sigue pasando.
- Revisar con el detector de largos que la volanta no se parta feo a 360 px.

## T2. Cierre

- `docs/claims.md`: sumar los lugares nuevos a la fila "Es un directorio de pymes de Paraguay".
- Ticket EP- en `ROADMAP.md`. No hace falta decisión nueva (sale de D-044).
