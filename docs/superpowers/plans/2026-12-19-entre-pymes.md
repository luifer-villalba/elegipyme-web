# Entre Pymes: plan del cambio de nombre

> **Para agentes:** SUB-SKILL REQUERIDA: superpowers:subagent-driven-development (recomendada) o superpowers:executing-plans. Los pasos usan casillas (`- [ ]`).

**Objetivo:** el sitio pasa a llamarse **Entre Pymes**, con dominio **entrepymes.com.py** y el logo nuevo: una ronda de 4 toldos en rojo y azul.

**Arquitectura:** el nombre y el dominio salen de `src/config.ts` (`SITE_NAME`, `SITE_URL`); todo lo demás los lee de ahí. Los trazos del logo viven en un solo módulo (`src/components/marca.ts`), que usan el componente `Logo.astro` y el script que genera el favicon y los íconos. Lo interno no cambia de nombre: el proyecto de Pages `elegipyme-web`, la D1 `elegipyme`, el R2, el repo y las claves de `localStorage`.

**Tecnología:** Astro + Tailwind 4, Vitest, Playwright y `@resvg/resvg-js` (ya está en el repo) para los PNG.

**Spec:** decisiones del dueño en la charla del 19/12/2026, que se registran como D-056 en la Tarea 4. Lienzo del logo: https://claude.ai/artifact/7yeKouomzKcR4u889D3Pqj, con la variante A y la paleta 4 "Paraguay".

## Restricciones globales

- Nombre: `Entre Pymes`, siempre así, con las dos mayúsculas y sin tilde. Dominio: `entrepymes.com.py`. URL por defecto: `https://entrepymes.com.py`.
- Saludo de WhatsApp: `Hola, te encontré en Entre Pymes` (en `MENSAJE_WHATSAPP` y en `SALUDO` de `pedido.ts`, que lleva el punto final).
- Colores del logo:
  - en claro, `--color-logo-rojo: #D52B1E` y `--color-logo-azul: #0038A8`;
  - en oscuro, `#F0473A` y `#5B8DEF`, en el bloque `:root[data-tema="oscuro"]`;
  - además, fijos en los dos temas para el pie y las bandas de tinta: `--color-logo-rojo-oscuro: #F0473A` y `--color-logo-azul-oscuro: #5B8DEF`.
- Los colores del logo se usan solo en el logo. `--color-marca` (#E30613) y `--color-sello` quedan solo para el sello "Socio Asomipymes".
- Wordmark: "Entre" en `texto` (en el pie, `sobre-color`) y "Pymes" en `logo-azul`. En el pie, que es una banda de tinta, "Pymes" va en el azul de oscuro (#5B8DEF) para que contraste.
- Trazos del logo (viewBox `0 0 100 100`, en este orden, con colores alternados rojo, azul, rojo, azul):
  1. `M54.1 3.18A47 47 0 0 1 96.82 45.9L77.89 47.56A6.46 6.46 0 0 1 73.83 35.3A6.46 6.46 0 0 1 64.7 26.17A6.46 6.46 0 0 1 52.44 22.11Z`
  2. `M96.82 54.1A47 47 0 0 1 54.1 96.82L52.44 77.89A6.46 6.46 0 0 1 64.7 73.83A6.46 6.46 0 0 1 73.83 64.7A6.46 6.46 0 0 1 77.89 52.44Z`
  3. `M45.9 96.82A47 47 0 0 1 3.18 54.1L22.11 52.44A6.46 6.46 0 0 1 26.17 64.7A6.46 6.46 0 0 1 35.3 73.83A6.46 6.46 0 0 1 47.56 77.89Z`
  4. `M3.18 45.9A47 47 0 0 1 45.9 3.18L47.56 22.11A6.46 6.46 0 0 1 35.3 26.17A6.46 6.46 0 0 1 26.17 35.3A6.46 6.46 0 0 1 22.11 47.56Z`
- No cambian:
  - los slugs ni las claves de `localStorage` (`elegipyme:borrador`, para no perder borradores a medio llenar);
  - los nombres de `wrangler.toml` (D1 `elegipyme`) ni el proyecto de Pages;
  - el host de prueba `elegipyme.test` en las pruebas.
- **QR ya impresos:** `elegipyme.org` nunca se registró (RDAP 404 el 19/12/2026). Hoy el sitio vive en `elegipyme-web.pages.dev`, que es `PUBLIC_SITE_URL` en Pages, y ese host sigue sirviendo el mismo sitio después del cambio. Los carteles impresos siguen andando sin redirección. No se agrega nada a `redirecciones.json`.
- Voseo en todo. Copy prohibido según CLAUDE.md.

## Foco de revisión

1. **Restos del nombre viejo en el sitio compilado**, como un "Elegí Pyme" o un "elegipyme.org" que se escape en el JSON-LD, `llms.txt`, el vCard o los datos abiertos. Esperado: ninguno. Lo controla el chequeo nuevo de `validate:build` (Tarea 1).
2. **Logo en modo oscuro y sobre la banda de tinta del pie**: el azul #0038A8 sobre tinta casi no se ve. Esperado: en oscuro y en el pie se usan los colores de oscuro. Lo prueba el e2e de la Tarea 2.
3. **Favicon en la pestaña oscura del navegador.** Esperado: se ve, con colores de oscuro vía `prefers-color-scheme`. Se controla mirando el SVG generado (Tarea 2).
4. **Cartel y stickers impresos en blanco y negro**: rojo y azul se vuelven grises parecidos. Esperado: los 4 toldos se distinguen por los huecos, no solo por el color. Ya está en la geometría y no necesita prueba.
5. **Mensaje de WhatsApp que ya circula**: los socios guardaron "te encontré en Elegí Pyme". Esperado: los links nuevos dicen Entre Pymes y nada se rompe. Lo prueban `ficha-pedido.test.ts` y el test de `MENSAJE_WHATSAPP` (Tarea 1).

---

### Tarea 1: nombre, dominio y textos

**Archivos:**
- Modificar:
  - `src/config.ts:28-31` (`SITE_NAME = 'Entre Pymes'` y el default de `SITE_URL` a `https://entrepymes.com.py`);
  - `astro.config.mjs:6` y `scripts/redirecciones.mjs:15` (mismo default);
  - `src/lib/alta/avisos/index.ts:23-24` (`nombre: SITE_NAME`, default `https://entrepymes.com.py`);
  - `src/lib/alta/avisos/resend.ts:9,15` (comentarios);
  - `src/lib/mensaje.ts:8`, `src/lib/ficha/pedido.ts:6`.
- Modificar los textos con "Elegí Pyme":
  - `src/pages/prensa.astro`, `src/pages/que-es.astro`, `src/pages/blog/[...lista].astro`;
  - `src/islands/formulario/privados.ts:197,202`;
  - `src/layouts/Base.astro:132` ("Qué es Entre Pymes");
  - `src/data/que-es.ts`, `src/lib/datos-abiertos/ficha-publica.ts:58` (usar `SITE_NAME`);
  - `src/content/blog/como-encontrar-una-pyme.md`;
  - los comentarios de `src/data/rubros.ts`, `src/styles/*.css`, `src/lib/**`, `src/components/BotonWhatsApp.astro`, `src/lib/presentacion.ts:30` y `src/config.ts:29`.
- Modificar `scripts/validate-build.mjs`: chequeo nuevo.
- Test: actualizar las cadenas en
  - `tests/ficha-pedido.test.ts`, `tests/panel-mensajes.test.ts`, `tests/avisos-plantillas.test.ts`, `tests/formulario-fin.test.ts`;
  - `e2e/alta.e2e.ts`;
  - y crear `tests/nombre.test.ts`.

**Interfaces:**
- Produce: `SITE_NAME === 'Entre Pymes'`, `SITE_URL` por defecto `https://entrepymes.com.py` y `SITE_HOST` derivado (`entrepymes.com.py`). Las Tareas 2 y 3 los leen.

- [ ] **Paso 1: escribir la prueba que falla** en `tests/nombre.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { SITE_NAME } from '../src/config'
import { MENSAJE_WHATSAPP } from '../src/lib/mensaje'
import { mensajePedido } from '../src/lib/ficha/pedido'

describe('nombre del sitio', () => {
  it('se llama Entre Pymes', () => expect(SITE_NAME).toBe('Entre Pymes'))
  it('el WhatsApp saluda con el nombre nuevo', () => {
    expect(MENSAJE_WHATSAPP).toBe('Hola, te encontré en Entre Pymes')
    expect(mensajePedido([])).toBe('Hola, te encontré en Entre Pymes. Quiero consultar por sus productos.')
  })
})
```

En los tests existentes, cambiá "Elegí Pyme" por "Entre Pymes" y `https://elegipyme.org` por `https://entrepymes.com.py`. No toques `elegipyme.test`.

- [ ] **Paso 2: correr y ver que falla.** `pnpm vitest run tests/nombre.test.ts`. Esperado: FAIL con `expected 'Elegí Pyme' to be 'Entre Pymes'`.

- [ ] **Paso 3: agregar el chequeo en `scripts/validate-build.mjs`.** Busca en cada `.html`, `.json`, `.txt`, `.xml`, `.md` y `.vcf` de `dist/` las cadenas `Elegí Pyme`, `Elegi Pyme` y `elegipyme.org`. Si encuentra una, imprime `Nombre viejo "<cadena>" en <archivo>` y sale con error, igual que los chequeos que ya existen. No se buscan `elegipyme-web.pages.dev` ni `elegipyme:borrador`.

- [ ] **Paso 4: cambiar los archivos de la lista.** Donde el texto lo permita, usá `SITE_NAME` en lugar de escribir el nombre. Después:

```bash
grep -rn "Elegí Pyme\|Elegi Pyme\|elegipyme\.org" src scripts astro.config.mjs tests e2e
```

Esperado: ninguna línea.

- [ ] **Paso 5: cadena completa.** `pnpm lint && pnpm check && pnpm test && pnpm build && pnpm validate:build`. Esperado: todo en verde, incluido el chequeo nuevo.

- [ ] **Paso 6: commit.** `git commit -m "Entre Pymes T1: nombre, dominio y textos"`

### Tarea 2: logo, favicon e íconos

**Archivos:**
- Crear:
  - `src/components/marca.ts`;
  - `scripts/iconos.mjs`;
  - `public/apple-touch-icon.png` (180×180), `public/icono-512.png` y `public/site.webmanifest`.
- Modificar:
  - `src/components/Logo.astro` (completo);
  - `public/favicon.svg` (generado);
  - `src/styles/tokens.css` (los 4 tokens `logo-*` de las Restricciones globales y el comentario de `marca`);
  - `src/styles/colores.ts` (los mismos 4 valores, para el script);
  - `src/layouts/Base.astro:67` (links a `apple-touch-icon` y `site.webmanifest`).
- Test: crear `tests/marca.test.ts` y sumar un caso a `e2e/oscuro.e2e.ts`.

**Interfaces:**
- Consume: `SITE_NAME` (Tarea 1).
- Produce: `TOLDOS: readonly string[]` (los 4 trazos de las Restricciones globales, en orden). `svgMarca(opciones: { rojo: string; azul: string }): string` devuelve el `<svg viewBox="0 0 100 100">` con los 4 `<path>` en colores alternados.

- [ ] **Paso 1: escribir la prueba que falla** en `tests/marca.test.ts`:

```ts
import { expect, it } from 'vitest'
import { TOLDOS, svgMarca } from '../src/components/marca'

it('la ronda tiene 4 toldos', () => expect(TOLDOS).toHaveLength(4))
it('alterna rojo y azul', () => {
  const svg = svgMarca({ rojo: '#D52B1E', azul: '#0038A8' })
  expect(svg.match(/fill="(#[0-9A-F]+)"/g)).toEqual([
    'fill="#D52B1E"', 'fill="#0038A8"', 'fill="#D52B1E"', 'fill="#0038A8"'
  ])
  expect(svg).toContain('viewBox="0 0 100 100"')
})
```

- [ ] **Paso 2: correr y ver que falla.** `pnpm vitest run tests/marca.test.ts`. Esperado: FAIL, no encuentra el módulo.

- [ ] **Paso 3: escribir `marca.ts`.** `TOLDOS` y `svgMarca` como dice el bloque Interfaces.

- [ ] **Paso 4: reescribir `Logo.astro`.** Mantiene sus props (`tamano`, `sobreOscuro`) y `aria-label={SITE_NAME}`. Dibuja un `<svg viewBox="0 0 100 100">` del tamaño `lado` actual con los 4 `TOLDOS`:
  - los impares en `fill-logo-rojo` y los pares en `fill-logo-azul`;
  - con `sobreOscuro`, `fill-logo-rojo-oscuro` y `fill-logo-azul-oscuro`, que son fijos y no cambian con el tema.

  El wordmark es `<span>Entre <span class="text-logo-azul">Pymes</span></span>` en Bricolage 800 (`font-titular` o la clase que usen hoy los titulares). Con `sobreOscuro`, "Pymes" va en `text-logo-azul-oscuro`.

- [ ] **Paso 5: escribir `scripts/iconos.mjs`.** Con `svgMarca` (importado de `src/components/marca.ts`, como ya hace el build con TS, o vía `tsx`; si no se puede, el script tiene su propia copia de `TOLDOS` y una prueba en `tests/marca.test.ts` compara que sean iguales). Escribe:
  - `public/favicon.svg`: la marca con `<style>` y `@media (prefers-color-scheme:dark)`, que cambia a #F0473A y #5B8DEF;
  - `public/apple-touch-icon.png` (180 px) y `public/icono-512.png` (512 px): la marca en claro sobre `#FFFFFF`, con 12 % de margen, renderizada con `@resvg/resvg-js`;
  - `public/site.webmanifest`: `{"name":"Entre Pymes","short_name":"Entre Pymes","icons":[{"src":"/icono-512.png","sizes":"512x512","type":"image/png"}],"theme_color":"#FFFFFF","background_color":"#FFFFFF","display":"browser"}`.

  Se corre a mano (`node scripts/iconos.mjs`) y se suben los archivos generados. No se corre en el build.

- [ ] **Paso 6: links en `Base.astro`.** Junto al favicon: `<link rel="apple-touch-icon" href="/apple-touch-icon.png" />` y `<link rel="manifest" href="/site.webmanifest" />`.

- [ ] **Paso 7: e2e en `e2e/oscuro.e2e.ts`.** Prueba `el logo del pie usa los colores de oscuro`: en `/`, el primer `path` del logo del pie tiene `fill` calculado `rgb(240, 71, 58)`. Y en modo oscuro (botón del pie), el `path` del logo del encabezado también.

- [ ] **Paso 8: correr y mirar.** `pnpm test`, después `LD_LIBRARY_PATH=$HOME/.cache/elegipyme-libs pnpm test:e2e e2e/oscuro.e2e.ts`. Las dos en verde. Captura a 360 px del encabezado y el pie, en claro y en oscuro, guardada en el scratchpad y mostrada al dueño en el reporte.

- [ ] **Paso 9: commit.** `git commit -m "Entre Pymes T2: logo de la ronda, favicon e íconos"`

### Tarea 3: carteles, stickers y portadas

**Archivos:**
- Revisar `src/pages/[slug]/cartel.astro`, `src/pages/[slug]/stickers.astro` (ya usan `<Logo />`) y `src/lib/portadas/kit.ts` y `portadas.ts` (Satori).
- Test: crear `tests/portadas-marca.test.ts` si las portadas dibujan el logo o el nombre.

**Interfaces:**
- Consume: `TOLDOS` y `svgMarca` (Tarea 2) y `SITE_NAME` y `SITE_HOST` (Tarea 1).

- [ ] **Paso 1: buscar.** `grep -n "toldo\|ladrillo\|SITE_\|Elegí" src/lib/portadas/*.ts src/pages/[slug]/*.astro`. Si las portadas no dibujan ni el logo ni el nombre, anotalo en el reporte y la tarea queda solo en el Paso 3.

- [ ] **Paso 2: si dibujan el logo viejo,** reemplazalo por `svgMarca({ rojo: '#D52B1E', azul: '#0038A8' })` como imagen embebida. Agregá la prueba `la portada lleva la ronda`: el SVG intermedio de Satori, o el que arme la función, contiene `TOLDOS[0]`.

- [ ] **Paso 3: mirar el cartel impreso.** Corré `pnpm build && pnpm preview`, abrí `/<slug de ejemplo>/cartel` y `/stickers` a 360 px y en vista de impresión (Playwright `page.emulateMedia({ media: 'print' })`) y guardá capturas. Esperado: logo nuevo nítido, "Entre Pymes" entero y el link corto con `entrepymes.com.py/<slug>` (en el build local, que usa la URL por defecto).

- [ ] **Paso 4: cadena completa y commit.** `pnpm lint && pnpm check && pnpm test && pnpm build && pnpm validate:build`, después `git commit -m "Entre Pymes T3: carteles y portadas"`.

### Tarea 4: decisiones, documentos y pasos del dueño

**Archivos:**
- Modificar:
  - `docs/decisiones.md` (D-056);
  - `ROADMAP.md` (EP-109);
  - `CLAUDE.md` (título, "Elegí Pyme" por "Entre Pymes", regla de colores del logo);
  - `README.md` y `REBRAND.md` (línea arriba: "Nombre reemplazado por Entre Pymes, D-056");
  - `docs/claims.md` (el nombre si aparece);
  - `docs/direccion-visual.md` (logo nuevo);
  - `docs/cloudflare-alta.md` (sección "Dominio entrepymes.com.py");
  - `docs/superpowers/plans/2026-12-19-hecho-en-paraguay.md` (cambiar "Elegí Pyme" por "Entre Pymes" en los textos que fija).
- Test: nada nuevo. La cadena completa pasa.

- [ ] **Paso 1: D-056 en `docs/decisiones.md`**, con fecha 2026-12-19:
  - el nombre pasa a Entre Pymes, la comunidad de pymes que se ayudan entre ellas;
  - el dominio es entrepymes.com.py (entrepymes.org y .com ya estaban tomados);
  - el logo es la ronda de 4 toldos en rojo y azul de la bandera, y reemplaza al toldo con ladrillos de D-042 (marcar D-042 "Reemplazada por D-056" en lo del logo);
  - lo interno (proyecto de Pages, D1, R2, repo) no cambia de nombre.

- [ ] **Paso 2: EP-109 en `ROADMAP.md`.** `- [x] EP-109 · Entre Pymes: nombre, dominio entrepymes.com.py por defecto, logo de la ronda, favicon e íconos (hecho el <fecha>, D-056; en dev)`. Debajo, `- [ ] EP-110 · Conectar entrepymes.com.py (pasos del dueño en docs/cloudflare-alta.md)`.

- [ ] **Paso 3: sección del dominio en `docs/cloudflare-alta.md`.** Numerada, para el dueño:
  1. Comprar entrepymes.com.py en nic.py.
  2. En Cloudflare, agregar el sitio entrepymes.com.py y, en nic.py, poner los nameservers que da Cloudflare.
  3. En Pages (elegipyme-web), Custom domains: entrepymes.com.py y www.entrepymes.com.py.
  4. En Pages, Settings, Variables, cambiar `PUBLIC_SITE_URL` a `https://entrepymes.com.py` y volver a desplegar.
  5. En Turnstile, agregar el dominio al widget.
  6. En Access, agregar `entrepymes.com.py/admin` y `entrepymes.com.py/api/admin`.
  7. Si se usa Resend, verificar el dominio y cambiar el remitente.
  8. `elegipyme-web.pages.dev` sigue andando para los QR ya impresos.

- [ ] **Paso 4: el resto de los documentos.** Grep final:

```bash
grep -rln "Elegí Pyme" --include=*.md . | grep -v "design-audit\|docs/superpowers/specs\|decisiones.md\|node_modules"
```

Esperado: solo `REBRAND.md` y los planes viejos ya hechos, que se dejan como historia.

- [ ] **Paso 5: memoria.** Actualizar `nombre-entre-pymes.md` con el dominio y el estado.

- [ ] **Paso 6: commit.** `git commit -m "Entre Pymes T4: D-056, EP-109 y pasos del dominio"`
