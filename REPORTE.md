# Reporte del modo nocturno: SEO y agentes IA

Fecha: 17/12/2026.

- Rama: `seo-agentes`. Sale de `main` en el commit 6a098a6 y existe solo en esta máquina.
- Plan: `docs/superpowers/plans/2026-12-17-seo-y-agentes-ia.md`.
- Spec: `docs/superpowers/specs/2026-12-17-seo-y-agentes-ia-design.md`.
- **No se hizo push, merge ni deploy.**
- El reporte de la noche anterior (ficha genial) sigue en el historial de git, en el commit 67651e8.

## 1. Resumen en 3 líneas

- El directorio ahora se puede leer como datos abiertos (CC BY 4.0): `/datos/fichas.json`, un `.md` por ficha, `/llms.txt` y `/llms-full.txt`. robots.txt nombra a los bots de IA.
- Hay páginas por ciudad y por rubro dentro de cada ciudad, y el sitio dice "Gratis para siempre, para cualquier pyme". El inicio tiene JSON-LD del sitio, con el buscador.
- `validate:build` controla lo nuevo: que no salgan muestras ni datos privados, que coincidan los slugs y que el sitemap esté completo. La cadena completa está en verde: 279 tests y 461 páginas.

## 2. Qué se hizo, por paso

| Paso | Commits | Qué |
|---|---|---|
| Spec y plan | 3454312, 25f291c | Diseño, D-015 (gratis para siempre), D-016 (datos abiertos CC BY 4.0), claims y ROADMAP EP-090…096 |
| 1. Ficha pública | 1243604, 1ccead6 | `src/lib/datos-abiertos/ficha-publica.ts`: qué campos salen, la cabecera de cita y el Markdown con escape (el texto de la pyme no rompe el formato) |
| 2. Archivos de datos | 5499564, cc36ced | `fichas.json`, `/<slug>.md`, `llms.txt`, `llms-full.txt`, constante `GRATIS`, slugs reservados `ciudad`, `datos` y `llms`; el resumen ya no dice que todas son socias |
| 3. Ciudades | c0f320a | `/ciudad`, `/ciudad/<c>` y `/ciudad/<c>/<rubro>` (mínimo 3 pymes), sitemap y pie |
| 4. Gratis, JSON-LD y robots | 19c7ef3, 6409be5 | Textos de gratis, Organization + WebSite con SearchAction, robots.txt para IA (con `/*/cartel` bloqueado también para ellos) |
| 5. Validación | 536d1fc, a23ba72 | `validate:build` revisa los datos abiertos; cómo medir las descargas en `docs/cloudflare-alta.md` |
| Revisión final | f483d5e, a094a90, 71f5b0b | `/ciudad` aparece solo si hay ciudades; listas blancas en vez de regex para datos privados; URL de la licencia en cada `.md` y en `llms-full.txt` |

Cada paso tuvo su revisión de spec y de calidad. Al final, opus revisó la rama completa, y los arreglos pasaron por una segunda revisión.

## 3. Decisiones tomadas y por qué

1. Tomé `/modo-nocturno`, que llegó justo después de "¿lo apruebo así?", como aprobación del spec y del plan. **Vale para trabajar en la rama, no para mergear.** Ver 6.1.
2. `emailPublico` no sale en los datos abiertos, porque el spec dice "nunca email". El fijo sí sale, como `telefono` en formato +595, y solo cuando no hay WhatsApp; si no, esa pyme quedaría sin contacto.
3. Medir las descargas no lleva código, porque Zaraz no corre en archivos estáticos. Se lee en las analíticas de Cloudflare del dominio.
4. No hay fecha de publicación por ficha, porque los datos guardados no la tienen. Se usa el `actualizado` del archivo.
5. "Verificada" queda en el `.md` como campo, igual que en la página. Ver 6.2.
6. "Central" (un departamento) queda como viene en los datos. Hoy genera la página `/ciudad/central`.
7. El copy que dice "socias de Asomipymes" (SITE_DESCRIPTION, pie, /rubro, volanta del inicio) queda como está, porque hoy es cierto. Ver 6.3.
8. Agregué dos textos sin que me los pidieras: la volanta "Tu ficha, sin costo" y "Sumá tu pyme. Es gratis" en el menú. Salen de D-015. Si no te gustan, se sacan en dos líneas.
9. En los `.md`, la lista blanca controla las etiquetas en negrita, no las filas "- X: valor". Esas filas chocan con precios reales, como "- RUC: desde Gs. 150.000" de un contador. La protección de fondo es otra:
   - `fichaPublica()` elige los campos uno por uno.
   - `fichas.json` se controla con una lista blanca de claves.
10. `/ciudad`, su link en el pie y su entrada en el sitemap aparecen solo si alguna ciudad llega a 3 pymes. Así, con la base D1 vacía (D-013, siembra de a una), el sitio igual se publica.

## 4. Hallazgos del código existente

- `FichaGuardada` no tiene fecha de publicación ni de modificación.
- Las ciudades están escritas a mano y con variantes. Las páginas de ciudad usan la grafía más usada, pero `fichas.json` lleva la de cada ficha.
- `docs/claims.md` choca con D-011: "verificado" está entre las palabras prohibidas, pero la ficha muestra la marca "Verificada".
- Un slug viejo de `src/data/redirecciones.json` no tiene `.md`. Está bien, porque redirige.

## 5. Qué falló y cómo quedó

- Tres agentes se quedaron sin memoria por leer archivos grandes de `dist/`. Ninguno perdió trabajo commiteado. El último dejó una edición sin comillas, que corregí a mano. Desde ahí, `dist/` se lee solo por conteos.
- Cada revisión encontró algo importante, y todo quedó arreglado:
  - Paso 1: el escape del Markdown.
  - Paso 2: el resumen decía que todas eran socias.
  - Paso 4: faltaba bloquear el cartel para los bots de IA.
  - Paso 5: el control de datos privados no miraba el texto de los `.md`.
  - Revisión final: con D1 vacía se trababa el deploy, y "RUC" en un precio daba falsa alarma.

## 6. Pendientes y decisiones que esperan al dueño

1. **Antes de mergear, confirmá D-015, D-016 y el texto exacto "Gratis para siempre, para cualquier pyme".** Es una promesa pública, y la revisión final pidió que la confirmes explícitamente.
2. **"Verificada"**: ¿se mantiene la marca (D-011) o se cambia la palabra por la regla de `claims.md`? Cambiarla toca dos lugares.
3. **El copy "socias de Asomipymes"** hay que cambiarlo cuando entre la primera pyme que no sea socia. Ojo con dos cosas:
   - el pie dice "Las pymes socias…" justo arriba de "para cualquier pyme";
   - `/sumate` promete gratis para cualquiera, pero el formulario sigue siendo por invitación (D-013).
4. **Rubros en ciudades grandes**: en Asunción los rubros quedan debajo de 87 tarjetas. Conviene subirlos.
5. **Logo del JSON-LD**: el de Organization es un SVG. Para Google conviene sumar uno en PNG.
6. **Cloudflare**:
   - Cuando haya fichas reales en D1, sacá el secreto `PERMITIR_EJEMPLO` de Pages.
   - El token de lectura de D1 y las variables se explican en `docs/cloudflare-alta.md`.
   - Si el `cf` CLI pide login, corré `! cf auth login`.
7. **Al aprobar fichas**: ninguna puede usar los slugs nuevos reservados `ciudad`, `datos` o `llms`. Si pasa, `cargar.ts` frena el build.
8. **Menores que quedaron para después**:
   - validar `fichas.json` contra un esquema;
   - que el "gratis" del JSON-LD dependa de `claims.md`;
   - un test de un slug de ciudad que choque con uno reservado;
   - "Razón social:" como etiqueta;
   - un test de que el JSON-LD del sitio va solo en el inicio.
9. **Integrar la rama**: decidí si mergear `seo-agentes` en `main` y hacer push, que publica, o abrir un PR. No hice ninguna de las dos.

## 7. Cómo verificar

```bash
export PATH=$HOME/.nvm/versions/node/v22.24.0/bin:$PATH
git switch seo-agentes
pnpm lint && pnpm lint:tokens && pnpm check && pnpm test && pnpm build && pnpm validate:build
pnpm exec astro preview   # abrí /llms.txt, /datos/fichas.json, /ciudad, /<slug>.md, /robots.txt
```

Sin verificar:
- Cómo leen el sitio los buscadores y las IA reales: eso se ve recién después de publicar.
- El Rich Results Test de Google.
- El comportamiento con D1 real (hoy vacía). Lo cubren la lógica condicional y `validate:build`, no una corrida real.
