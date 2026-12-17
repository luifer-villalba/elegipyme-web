# SEO y agentes IA · Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que el directorio se lea entero desde IA y buscadores (datos abiertos, `llms.txt`, `.md` por ficha, páginas por ciudad) y que diga en todos lados "gratis para siempre, para cualquier pyme".

**Architecture:** Todo estático en el build de Astro. Un módulo único (`src/lib/datos-abiertos/`) arma la versión pública de cada ficha; de ahí salen el JSON, cada `.md` y `llms-full.txt`. Endpoints `.ts` en `src/pages/` como `sitemap.xml.ts`. Páginas de ciudad como `src/pages/rubro/[rubro].astro`.

**Tech Stack:** Astro 7 (endpoints estáticos), TypeScript, vitest, Tailwind 4 por tokens.

**Spec:** `docs/superpowers/specs/2026-12-17-seo-y-agentes-ia-design.md`

## Global Constraints

- Voseo en textos, comentarios, commits y nombres (`fichaPublica`, no `publicFicha`).
- Las fichas de muestra (`s.muestra`) nunca entran en datos, `.md`, `llms*`, ciudades ni sitemap.
- Nada de `campos-privados.json` ni `emailPublico` en los archivos nuevos. Sí van `whatsapp`, `fijo`, `web` y `redes` (ya públicos en la ficha).
- Campo sin dato: no aparece (ni `null`, ni `""`, ni `[]`, ni "undefined").
- Cabecera de cita exacta: `Fuente: Elegí Pyme (<SITE_HOST>) · Licencia CC BY 4.0 · Gratis para siempre, para cualquier pyme · Actualizado: <AAAA-MM-DD>`.
- Licencia: `CC BY 4.0`, URL `https://creativecommons.org/licenses/by/4.0/deed.es`.
- Umbral de páginas de ciudad: `MINIMO_CIUDAD = 3` pymes (para ciudad y para ciudad+rubro).
- Copy: solo afirmaciones de `docs/claims.md`; palabras prohibidas de CLAUDE.md; diseño por tokens; controles ≥ 44 px; 360 px.
- Cadena completa al cerrar cada tarea: `pnpm lint && pnpm lint:tokens && pnpm check && pnpm test && pnpm build && pnpm validate:build`.

## Review Focus

1. Ciudad escrita distinto ("Asuncion" / "Asunción" / " asunción ") → una sola página, con el nombre más usado. Test en Task 3.
2. Ficha sin ciudad → no está en ninguna página de ciudad ni rompe nada. Test en Task 3.
3. Ficha con solo teléfono fijo y sin WhatsApp → su `.md` y su JSON llevan `telefono`, no `whatsapp`. Test en Task 1.
4. Texto con `#`, `*` o saltos de línea en descripción → el `.md` no rompe la estructura (los encabezados siguen siendo los nuestros). Test en Task 1.
5. Una ciudad cuyo slug coincide con un rubro o un reservado → no choca: viven bajo `/ciudad/`. Test en Task 3 (slug "rubro" dentro de `/ciudad/` es válido).

---

### Task 1: Ficha pública para datos abiertos

**Files:**
- Create: `src/lib/datos-abiertos/ficha-publica.ts`
- Test: `tests/datos-abiertos.test.ts`

**Interfaces:**
- Produces:
  - `LICENCIA = { nombre: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/deed.es' }`
  - `cabeceraCita(fecha: Date): string` (fecha en `AAAA-MM-DD`, ver Global Constraints)
  - `type FichaPublica` y `fichaPublica(s: Socio): FichaPublica` — claves: `nombre, url, rubro` (nombre legible del rubro), `rubros_secundarios?, ciudad?, barrio?, frase?, descripcion?, productos?, mas_pedido?, precios? ({que, desde_gs})`, `horarios?` (filas de texto de `horario.ts`, p. ej. "Lunes: 18:00 a 2:00 (del día siguiente)"), `cobertura?` (texto), `pagos?` (textos de `textos.ts`), `vende_a?`, `factura?`, `desde?` (año), `socia_asomipymes: boolean`, `verificada: boolean`, `whatsapp?` (`https://wa.me/...`), `telefono?` (fijo solo si no hay WhatsApp), `web?`, `redes?` ({nombre, url}). Sin claves con valor vacío.
  - `fichaEnMarkdown(f: FichaPublica, fecha: Date): string` — `# <nombre>`, la cabecera de cita, y secciones `## Qué ofrece`, `## Horarios`, `## Cómo contactar` solo si tienen dato. Texto de la pyme con `#`, `*`, `_`, `[`, `]` escapados y saltos de línea convertidos en espacio.

- [ ] Step 1: tests — `fichaPublica` de una ficha de muestra completa tiene `nombre`, `url` absoluta (`SITE_URL/<slug>`), `rubro` legible; ninguna clave de `campos-privados.json` ni `emailPublico`; `JSON.stringify` no contiene `null`, `""` ni `[]`.
- [ ] Step 2: tests — ficha solo con fijo: `telefono` presente, `whatsapp` ausente. Ficha mínima (nombre + rubro): solo `nombre, url, rubro, socia_asomipymes, verificada`.
- [ ] Step 3: tests — `fichaEnMarkdown` con descripción `"# Hola\n*oferta*"`: una sola línea que empieza con `# ` (el nombre); contiene la cabecera de `cabeceraCita`; sin secciones vacías (ningún `## ` seguido de otro `## ` o del final).
- [ ] Step 4: correr, ver fallar; implementar reusando `horario.ts`, `cobertura.ts`, `textos.ts`, `rubroPorSlug`, `urlFicha`; correr, ver pasar.
- [ ] Step 5: commit "Datos abiertos: la ficha pública y su versión en texto".

### Task 2: `fichas.json`, `.md` por ficha, `llms.txt` y `llms-full.txt`

**Files:**
- Create: `src/pages/datos/fichas.json.ts`, `src/pages/[slug].md.ts`, `src/pages/llms.txt.ts`, `src/pages/llms-full.txt.ts`, `src/lib/datos-abiertos/llms.ts`
- Modify: `src/pages/[slug]/index.astro` (agregar `<link rel="alternate" type="text/markdown" href="/<slug>.md">` vía un slot/prop de `Base.astro` si no hay uno; solo si `!s.muestra`), `src/config.ts` (sumar `'ciudad'`, `'datos'`, `'llms'` a `SLUGS_RESERVADOS`)
- Test: `tests/datos-abiertos.test.ts` (sumar)

**Interfaces:**
- Consumes: Task 1.
- Produces: `textoLlms(opc: { socios: Socio[]; ciudades: {slug,nombre,cantidad}[]; fecha: Date }): string` y `textoLlmsCompleto(socios: Socio[], fecha: Date): string` en `llms.ts`. Task 3 pasa las ciudades; hasta entonces `ciudades: []`.

- [ ] Step 1: tests de `textoLlms` — empieza con `# Elegí Pyme`, línea `> ` de resumen, contiene "Gratis para siempre, para cualquier pyme", "CC BY 4.0", links absolutos a `/datos/fichas.json`, `/llms-full.txt`, `/rubro/<slug>` de cada rubro con socios; sin ninguna ficha `muestra`.
- [ ] Step 2: tests de `textoLlmsCompleto` — cabecera de cita, una sección `## <nombre>` por ficha no-muestra, ordenadas por nombre.
- [ ] Step 3: implementar; endpoints con `Content-Type` `application/json; charset=utf-8`, `text/markdown; charset=utf-8`, `text/plain; charset=utf-8`. `fichas.json` = `{ fuente, url, licencia, url_licencia, gratis: "Gratis para siempre, para cualquier pyme", actualizado, cantidad, fichas: FichaPublica[] }`. Fecha: la del build (la misma que `build-info.json`).
- [ ] Step 4: cadena completa; mirar `dist/llms.txt` y un `dist/<slug>.md` a mano.
- [ ] Step 5: commit "llms.txt, fichas.json y cada ficha en texto".

### Task 3: Páginas por ciudad

**Files:**
- Create: `src/lib/ciudades.ts`, `src/pages/ciudad/index.astro`, `src/pages/ciudad/[ciudad]/index.astro`, `src/pages/ciudad/[ciudad]/[rubro].astro`
- Modify: `src/pages/sitemap.xml.ts`, `src/pages/llms.txt.ts` (pasar ciudades)
- Test: `tests/ciudades.test.ts`

**Interfaces:**
- Produces: `MINIMO_CIUDAD = 3`; `ciudadesConSocios(socios: Socio[]): { slug: string; nombre: string; cantidad: number; rubros: { slug: string; nombre: string; cantidad: number }[] }[]` — agrupa por `slugificar(ciudad)`, nombre = la escritura más usada, excluye muestras y fichas sin ciudad, solo ciudades con `cantidad >= 3`, y en `rubros` solo los que tienen `>= 3`. Orden: más pymes primero, empate por nombre.

- [ ] Step 1: tests — "Asuncion", "Asunción", " asunción " cuentan como una ciudad con nombre "Asunción" (2 de 3); ciudad con 2 pymes no aparece; ficha sin ciudad ignorada; muestra ignorada; rubro con 2 pymes dentro de una ciudad de 5 no aparece en `rubros`.
- [ ] Step 2: implementar `ciudades.ts`.
- [ ] Step 3: páginas — `/ciudad` (lista de ciudades), `/ciudad/<ciudad>` (Encabezado "Pymes de <b>Asunción</b>" + `TarjetaSocio`, fichas completas primero como `/rubro/[rubro]`, y links a sus rubros), `/ciudad/<ciudad>/<rubro>` ("<Rubro> en <b><Ciudad></b>"). `Migas` en las tres. Título y descripción con conteo. Sumar al sitemap. Link a `/ciudad` en el pie de `Base.astro` ("Por ciudad").
- [ ] Step 4: cadena completa; captura a 360 px de `/ciudad/asuncion`.
- [ ] Step 5: commit "Páginas por ciudad y por rubro en cada ciudad".

### Task 4: "Gratis para siempre", JSON-LD del sitio y `robots.txt`

**Files:**
- Modify: `src/pages/index.astro`, `src/pages/sumate.astro`, `src/components/LlamadoSumate.astro`, `src/layouts/Base.astro` (pie), `src/pages/robots.txt.ts`, `src/lib/schema.ts`
- Test: `tests/schema.test.ts` (sumar), `tests/robots.test.ts`

**Interfaces:**
- Produces: `GRATIS = 'Gratis para siempre, para cualquier pyme'` en `src/config.ts`; `jsonLdSitio(): Record<string, unknown>` en `schema.ts` → `@graph` con `Organization` (name, url, logo, description con GRATIS) y `WebSite` (name, url, `potentialAction` SearchAction a `/buscar?q={search_term_string}`), usado en el inicio.

- [ ] Step 1: tests — `jsonLdSitio()` tiene `Organization` y `WebSite`, su `description` contiene GRATIS; `robots.txt` contiene `User-agent: GPTBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `CCBot`, cada uno con `Allow: /`, sigue `Disallow: /*/cartel` para `*`, y las líneas `Sitemap:` y un comentario `# Para IA: <SITE_URL>/llms.txt`.
- [ ] Step 2: implementar. Copy: en `/sumate` y `LlamadoSumate` el "si sos socio, es gratis" pasa a GRATIS; en el pie un renglón con GRATIS y "Datos abiertos (CC BY 4.0)" enlazando a `/llms.txt`; en el inicio, GRATIS junto al llamado a sumarse (sin cambiar el hero). Comprobar que `/buscar?q=` es la URL real del buscador; si no, ajustar el SearchAction.
- [ ] Step 3: cadena completa; capturas 360 px del pie y `/sumate`.
- [ ] Step 4: commit "Gratis para siempre en el sitio, JSON-LD del sitio y robots.txt para IA".

### Task 5: Controles del build y medición

**Files:**
- Modify: `scripts/validate-build.mjs`, `docs/cloudflare-alta.md` (o README: cómo mirar descargas)

- [ ] Step 1: `validate-build.mjs` — sumar `.md` a la búsqueda de datos privados; `fichas.json` existe, `cantidad === slugs.length`, ningún slug de muestra, ningún `null` ni `""`; cada slug de `slugs.json` tiene `/<slug>.md` y viceversa; `llms.txt` y `llms-full.txt` existen y todo link absoluto a `SITE_URL` dentro apunta a algo que existe en `dist/`; ninguna página `/ciudad/...` lista menos de 3 tarjetas (contar `data-slug` o el marcador que use `TarjetaSocio`); en producción, ninguna `muestra` en `fichas.json`.
- [ ] Step 2: romper a propósito (copiar un `null` en `dist/datos/fichas.json`) y ver fallar; restaurar con `pnpm build`.
- [ ] Step 3: medición — los archivos estáticos no corren JS, así que Zaraz no los cuenta. Documentar dónde se ven las descargas (Cloudflare → el dominio → Analytics → rutas más pedidas, cuando `elegipyme.org` esté en Cloudflare). Sin código.
- [ ] Step 4: ROADMAP: marcar EP-090…EP-096; cadena completa; commit "validate:build mira los datos abiertos; cómo medir las descargas".
