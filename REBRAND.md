> Nombre reemplazado por Entre Pymes (D-058, 19/12/2026).
> Reemplazado por D-043 (18/12/2026) en lo visual. El ángulo y los CTAs siguen.

# Rebrand: "Directo a la pyme"

Rama `rebrand-punch`. Solo copy y visual: no se tocó lógica, datos, buscador, slugs, QR ni deploy.

## Qué es el negocio

Elegí Pyme es el buscador de los socios de Asomipymes. A quién le sirve: a una persona con el celular que necesita algo (pan, un contador, una imprenta) y no sabe a quién pedírselo. También a la pyme socia, que recibe una ficha gratis con link corto, WhatsApp y cartel con QR.

Lo que lo diferencia (y está en el código): buscás por lo que necesitás, no por nombre (sinónimos y corrector), y un toque te lleva al WhatsApp de la pyme con "Hola, te encontré en Elegí Pyme". No hay registro ni intermediario.

## Lo que era genérico

- Hero "¿Qué necesitás hoy?": la pregunta de cualquier marketplace o delivery.
- Bajada "Encontrá entre N empresas socias…": describía el directorio en lugar de decir qué ganás.
- "Lo más buscado": la lista está fija en `config.ts`, no sale de búsquedas reales. Era un dato inventado.
- "Buscá por rubro", "Conocé a nuestros socios", "Ver otros": títulos de cualquier directorio.
- "¿No encontrás lo que buscás?": el texto estándar para un resultado vacío.
- "¿Sos socio? Tu ficha es gratis": la oferta estaba bien, pero no decía para qué sirve.
- Ficha: "Conocé lo que ofrecemos" (habla en nombre del socio), "Compartí esta ficha".
- Pie "Directorio de las empresas socias de Asomipymes." y la meta description: la descripción de un catálogo.
- Visual: hero en gris claro, todo al mismo peso, títulos de sección chicos, íconos negros. Nada marcaba un recorrido.

## Ángulos

1. **Directo a la pyme (elegido).** Buscás lo que necesitás y le escribís a la pyme por WhatsApp, sin intermediarios ni registro.
2. **Comprale al de acá.** El orgullo de consumir lo paraguayo, una pyme en vez de una cadena.
3. **El respaldo del gremio.** El sello de Asomipymes como garantía.

**Por qué el 1:** es lo que el producto hace de verdad, y se ve en cada pantalla: el buscador, el botón verde, el mensaje "te encontré en Elegí Pyme" y el QR. Se puede demostrar sin inventar nada. Además, el nombre ya es un imperativo ("Elegí"), y el copy sigue con imperativos: "Encontrá", "Pedíselo", "Escribile".

**Por qué no el 2:** "Comprá local" vale para cualquier campaña de consumo local. La gente llega con una necesidad, no con una causa, y el repo no tiene datos de impacto que lo respalden.

**Por qué no el 3:** el sello dice que la pyme es socia, no que esté verificada. Vender garantía sería inventarla (ver TODO).

## Cambios por archivo

### Visual
- `src/styles/tokens.css`: nuevo `--color-sobre-oscuro-suave` (texto secundario sobre tinta, 9:1) y `--text-5xl` para el título del inicio.
- `scripts/check-contrast.mjs`: suma los pares nuevos (suave sobre tinta y terracota como ícono sobre beige). No se aflojó ningún control.
- `src/styles/global.css`: `.banda-oscura` (fondo tinta, texto blanco y foco visible en blanco), `.volanta`, `.numero-paso`, y `.titulo-seccion` más grande y más apretado.

### Inicio (`src/pages/index.astro`)
- Hero en banda oscura. Volanta con el número real de socios. Título: **"Encontrá la pyme que lo tiene. Pedíselo directo."** Bajada con ejemplos concretos y "sin intermediarios".
- "Lo más buscado" → "Probá con" (la lista es fija, no medida).
- Nueva franja "Así de directo" con los 3 pasos reales: escribí, elegí, escribile por WhatsApp.
- "Buscá por rubro" → "¿Ya sabés el rubro?"; íconos en terracota.
- "Conocé a nuestros socios" / "Ver otros" → "Pymes que capaz no conocías" / "Mostrame otras".

### Componentes
- `LlamadoSumate.astro`: banda oscura. "Que te encuentren por lo que vendés." CTA "Quiero mi ficha gratis".
- `LlamadoPedido.astro`: "¿No está lo que buscás? Pedilo." CTA "Publicar mi pedido". Lleva un TODO.
- `Buscador.astro`: placeholder "Pan, abogado, imprenta…".

### Páginas
- `src/layouts/Base.astro`: título por defecto "Elegí Pyme: encontrá la pyme y escribile directo"; pie "Las pymes socias de Asomipymes, a un WhatsApp de distancia."
- `src/config.ts`: solo `SITE_DESCRIPTION`, que es la meta description del sitio.
- `src/pages/sumate.astro`: hero oscuro con el sello y la escena real (alguien busca, aparece tu ficha, te escribe). Cada beneficio dice para qué sirve, y el del WhatsApp usa `MENSAJE_WHATSAPP`. Botón arriba y abajo. Lleva un TODO.
- `src/pages/buscar.astro` y `src/islands/buscador.ts`: los mensajes hablan de "pymes" y no de "socios". Sin resultados: "Ninguna pyme tiene “X” en su ficha." y qué probar.
- `src/pages/rubro/index.astro` y `[rubro].astro`: "Todos los rubros", bajada, contador en pymes, meta description con el número real.
- `src/pages/[slug]/index.astro`: "Escribile por WhatsApp", "Lo que ofrece", "Pasá el dato". La meta description sin descripción menciona WhatsApp solo si el socio lo tiene.
- `src/pages/[slug]/cartel.astro`: "Escaneá y mirá lo que hacemos" (solo el caso sin WhatsApp; el QR no cambia).
- `src/pages/404.astro`: "Este link no lleva a ningún lado."
- `src/islands/socios-azar.ts`, `src/lib/socio.ts`: solo comentarios con el título nuevo.

## Verificado

`pnpm lint`, `lint:tokens`, `check`, `test` y `build` + `validate:build` pasan (423 páginas, 200 fichas). Revisado a 360 y 1280 px, sin desborde horizontal.

## TODO de datos que faltan

1. **"Lo más buscado" real**: si se quiere volver a ese título, hace falta sacar los términos de la analítica (Zaraz). Hasta entonces es "Probá con".
2. **Plazo de publicación** de una ficha nueva (`sumate.astro`): con el dato ("en 48 horas"), el CTA puede prometer tiempo.
3. **Dónde se publica un pedido y quién lo ve** (`LlamadoPedido.astro`): con eso, el llamado puede prometer respuesta.
4. **Qué garantiza el sello "Socio Asomipymes"**: si Asomipymes verifica algo (RUC al día, local real), es una prueba fuerte para el ángulo de confianza. Hoy no se dice.
5. **Prueba de que funciona**: mensajes recibidos vía Elegí Pyme (el texto "te encontré en Elegí Pyme" permite contarlos) o testimonios de socios. Irían en `/sumate`.
6. **`SIGNUP_FORM_URL` en producción**: sin esa variable, `/sumate` queda sin botón para sumarse.

---

# Segunda vuelta: lo que se tomó de mamiru-web

mamiru-web no se ve genérico por cómo está armado, no por su paleta. Se tomó el método y no la marca: ni el teal, ni Inter, ni el dorado, ni los mosaicos de fotos.

| En Mamiru | En Elegí Pyme |
|---|---|
| Titular en dos pesos (300 + bold teal-deep) | `.titular`, `.h1`, `.h2`: Manrope 300 con la parte que importa en `<b>` 800 terracota (aclarado sobre tinta) |
| Escala de display fluida con `clamp()` y tracking negativo por rol | Tokens `--text-titular`, `--text-h1`, `--text-h2`, `--text-bajada` y `--tracking-*` |
| Cabecera de sección siempre igual (eyebrow → título → bajada) | `Encabezado.astro`: volanta → titular → filete → bajada |
| Filete dorado bajo el titular: el único adorno | `.filete` terracota de 40 × 2 px |
| Las secciones se separan por superficie, no por líneas | Tinta → blanco → papel → gris → tinta en el inicio; `.seccion` para el ritmo vertical |
| Gutter que crece con la pantalla | `--gutter` 16 → 24 → 40 px y contenedor de 76rem |
| Pie corto en tinta con frase de marca | "Elegí pyme. Escribile directo." con filete, links y franja de hechos |
| Franja de confianza solo con claims confirmados | `FranjaHechos.astro` + `docs/claims.md` |
| Tiles de categoría con foto | `TileRubro.astro`: el color y la trama de cada rubro, los mismos de las portadas. Es la identidad visual propia del sitio |
| Cabecera de página con migas | `Migas.astro`; la página de rubro abre en su color con la trama, como una portada |
| Reglas de copy en CLAUDE.md (CTAs canónicos, prohibidas) | Sección "Copy y diseño" en `CLAUDE.md` |

Otros cambios:
- El terracota pasó de `#BB4826` a `#B3431F` para llegar a AA también sobre gris y beige (volanta y palabra fuerte).
- Tokens nuevos: `--color-accion-sobre-oscuro` y `--color-linea-oscura`; los controles de contraste suman sus pares.
- El filete es un `<div>` decorativo: `validate:build` no acepta `<span>` vacíos y ese control no se tocó.

No se tomó: scroll reveal ni islas Preact (el sitio pide JS mínimo), radios de píldora (la regla es de 4 a 8 px), fotos de producto (los socios no tienen).
