# Elegí Pyme: reglas del proyecto

Directorio de socios de Asomipymes. Astro estático + Tailwind 4, datos desde una planilla publicada como CSV. Ver README.md para correrlo.

## Idioma

- Todo en español de Paraguay con voseo: textos del sitio, comentarios, commits, nombres de funciones y variables ("buscá", "escribí", "tenés"; nunca "busca", "escribe", "tienes").
- Texto corto y concreto, para gente común desde el celular.

## Reglas que se controlan solas

Si las rompés, falla el CI. No las desactives ni agregues excepciones para que pase.

- **Colores solo por tokens** (`pnpm lint:tokens` → `scripts/check-tokens.mjs`). Ningún hex, rgb, paleta de Tailwind (`text-gray-500`), `black`/`white` ni color arbitrario fuera de `src/styles/tokens.css`, `src/styles/colores.ts` (para Satori y el QR, iguales a los tokens) y `src/data/rubros.ts`.
- **Texto mínimo 12 px** (`text-xs` es el más chico; nada de `text-[10px]`).
- **Contraste AA** (`scripts/check-contrast.mjs`): todo par texto/fondo ≥ 4,5:1, bordes de controles ≥ 3:1, cada color de rubro ≥ 4,5:1 con blanco, sin hex repetidos en los tokens.
- **Sitio compilado** (`pnpm validate:build`): sin links internos rotos, ninguna ficha con "—", "Sin datos", "undefined", elementos vacíos o links a medio armar; slugs únicos y no reservados; og:image existe; JSON-LD LocalBusiness con name, url e image.
- **Buscador** (`pnpm test`): "joyas" trae Ronmariel, Rincón de Paz y La Victoria; "aro" no trae Aromita; "plata" no trae LPSoft; "jollas" sugiere "joyas".
- **Slugs reservados**: un socio que genera `buscar`, `rubro`, etc. rompe el build.

## Reglas que dependen de vos

- **Nada de relleno.** Si falta un dato, no se muestra su fila ni su botón. Nunca "—", "Sin datos", "No disponible", "Próximamente" ni texto genérico inventado. Cada campo opcional va dentro de un `{dato && …}`.
- **Datos privados**: nunca mostrar, guardar en el índice ni mandar a la analítica RUC, Contacto, Notas ni Fuente. El sitio no lee esas columnas; no las agregues al esquema. No subas al repo un CSV con esas columnas.
- **Analítica sin datos personales**: solo el slug del socio y el término buscado (cortado a 100 caracteres).
- **Diseño sobrio**: sin pasteles, sin degradés, sin emojis, sin tarjetas con borde izquierdo de color. El rojo de marca (`marca`) solo en el logo y el sello.
- **Controles de 44 px mínimo** (`min-h-11` o las clases `.boton`, `.campo` y `.chip`), radios de 4 a 8 px, Manrope.
- **Mobile-first**: probá cada pantalla a 360 px de ancho.
- **JS mínimo**: solo islas chicas en `src/islands/`. El índice del buscador se carga con `import()` recién cuando la persona escribe.
- **QR impresos**: no cambies cómo se arma un slug sin pensar en los carteles ya impresos. Si un slug tiene que cambiar, usá la columna Slug o `src/data/redirecciones.json`.
- **Colores nuevos**: primero en `tokens.css` (y en `colores.ts` si lo usa Satori o el QR), después en el código. Para un rubro nuevo, ver README.

## Copy y diseño

- **Claims**: el sitio solo afirma lo que está en `docs/claims.md`. Si falta un dato, el texto va sin él y queda un TODO.
- **Ángulo**: "directo a la pyme". Ver `REBRAND.md`.
- **CTAs**: Escribile por WhatsApp · Ver ficha · Mostrame otras · Publicar mi pedido · Quiero mi ficha gratis. Se dice "pyme" para quien busca y "socio" para el gremio.
- **Prohibido**: soluciones, calidad, innovación, pasión, a tu medida, líderes, comprometidos, verificado, garantizado, "lo más buscado".
- **Titulares en dos pesos**: el resto en 300 y la parte que importa en `<b>` (800 terracota). Usá `Encabezado.astro` (volanta → titular → filete → bajada), no títulos sueltos. `.titulo-seccion` queda para rótulos funcionales (Contacto, Lo que ofrece).
- **Tamaños de display**: `.titular`, `.h1`, `.h2`, `.bajada` (fluidos). Nada de `text-4xl md:text-5xl` a mano.
- **Secciones**: se separan por cambio de superficie (tinta, blanco, papel, gris), no por líneas. Aire con `.seccion`.
- **Rubros**: su color y su trama (`TileRubro`, `TramaRubro`) son la identidad visual. El texto va sobre el color plano, nunca sobre la trama.

## Dónde está cada cosa

- `src/config.ts`: variables de entorno (se leen solo ahí) y constantes.
- `src/lib/socio.ts`: esquema Zod y limpieza de cada fila (teléfonos, mayúsculas, redes, slugs).
- `src/lib/busqueda/motor.ts`: buscador (Orama + sinónimos + corrector). `campos.ts` no importa nada de Node: lo usa el navegador.
- `src/lib/portadas/`: portadas con Satori + resvg.
- `src/data/rubros.ts`, `sinonimos.json`, `redes.ts`: lo que más se toca.
