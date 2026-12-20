# Entre Pymes: reglas del proyecto

Directorio de socios de Asomipymes; se llama Entre Pymes desde D-058 (antes Elegí Pyme; lo interno, como el proyecto de Pages, sigue como `elegipyme`). Astro estático + Tailwind 4, fichas desde la base D1 de Cloudflare (solo las aprobadas; sin D1, las de ejemplo). Ver README.md para correrlo.

## Idioma

- Todo en español de Paraguay con voseo: textos del sitio, comentarios, commits, nombres de funciones y variables ("buscá", "escribí", "tenés"; nunca "busca", "escribe", "tienes").
- Texto corto y concreto, para gente común desde el celular.

## Reglas que se controlan solas

Si las rompés, falla el CI. No las desactives ni agregues excepciones para que pase.

- **Sitio compilado** (`pnpm validate:build`): ningún dato privado en `dist/`; sin links internos rotos, ninguna ficha con "—", "Sin datos", "undefined", elementos vacíos o links a medio armar; slugs únicos y no reservados; og:image existe; JSON-LD LocalBusiness con name, url e image; ninguna sección con solo el título y nada después.
- **Buscador** (`pnpm test`): "joyas" trae Ronmariel, Rincón de Paz y La Victoria; "aro" no trae Aromita; "plata" no trae LPSoft; "jollas" sugiere "joyas".
- **Slugs reservados**: un socio que genera `buscar`, `rubro`, etc. rompe el build.

## Reglas que dependen de vos

- **Nada de relleno.** Si falta un dato, no se muestra su fila ni su botón. Nunca "—", "Sin datos", "No disponible", "Próximamente" ni texto genérico inventado. Cada campo opcional va dentro de un `{dato && …}`.
- **Datos privados**: nunca mostrar, guardar en el índice ni mandar a la analítica el contacto, RUC, cédula, razón social ni nada de `src/lib/ficha/campos-privados.json`. Viven en la tabla `privados` de D1, que el build no lee; `validate:build` frena si una de esas claves aparece en `dist/`. No subas al repo datos reales de contacto.
- **Analítica sin datos personales**: solo el slug del socio y el término buscado (cortado a 100 caracteres).
- **Diseño colorido y alegre, estilo A** (D-043, D-056): color vivo y plano, un color por bloque; sin sombras salvo los logos montados; color plano, sin degradés; botones y chips en píldora; radios grandes en tarjetas; movimiento suave (respetando `prefers-reduced-motion`); íconos de línea con texto al lado, sin emojis (D-057). Guía en `docs/direccion-visual.md`. El rojo de marca (`marca`) solo en el sello; el logo de la ronda usa solo los `logo-*` (D-058).
- **Modo oscuro**: a elección con el botón del pie (D-052); el sitio arranca en claro. Sale solo de `tokens.css` (`:root[data-tema="oscuro"]`). Texto terracota con `accion-texto`; sobre `sol`, `menta` o `coral`, `tinta`; sobre terracota, WhatsApp o rubro, `blanco`. `e2e/oscuro.e2e.ts` lo controla.
- **Controles de 44 px** (`min-h-11` o las clases `.boton`, `.campo` y `.chip`): es una recomendación. Radios de 8 a 28 px; Manrope para el texto y Bricolage Grotesque para los titulares.
- **Mobile-first**: probá cada pantalla a 360 px de ancho.
- **JS mínimo**: solo islas chicas en `src/islands/`. El índice del buscador se carga con `import()` recién cuando la persona escribe.
- **QR impresos**: no cambies cómo se arma un slug sin pensar en los carteles ya impresos. El slug se fija al aprobar la ficha; si tiene que cambiar, agregá la redirección en `src/data/redirecciones.json`.
- **Colores nuevos** (recomendado): primero en `tokens.css` (y en `colores.ts` si lo usa Satori o el QR), después en el código. Para un rubro nuevo, ver README.

## Copy y diseño

- **Claims**: el sitio solo afirma lo que está en `docs/claims.md`. Si falta un dato, el texto va sin él y queda un TODO.
- **Ángulo**: "directo a la pyme". Ver `REBRAND.md`.
- **CTAs**: Escribile por WhatsApp · Ver ficha · Mostrame otras · Publicar mi pedido · Quiero mi ficha gratis. Se dice "pyme" para quien busca y "socio" para el gremio.
- **Prohibido**: soluciones, calidad, innovación, pasión, a tu medida, líderes, comprometidos, verificado, garantizado, "lo más buscado".
- **Titulares en Bricolage 800**: la parte que importa va en `<b>`: sobre fondo claro, en terracota `accion` con subrayado amarillo `sol`; sobre un bloque de color, en `sol`. Usá `Encabezado.astro` (volanta → titular → filete → bajada), no títulos sueltos. `.titulo-seccion` queda para rótulos funcionales (Contacto, Lo que ofrece).
- **Tamaños de display**: `.titular`, `.h1`, `.h2`, `.bajada` (fluidos). Nada de `text-4xl md:text-5xl` a mano.
- **Secciones**: se separan por cambio de superficie (tinta, blanco, papel, gris), no por líneas. Aire con `.seccion`.
- **Rubros**: su color y su trama (`TileRubro`, `TramaRubro`) son la identidad visual. El texto va sobre el color plano, nunca sobre la trama.

## Rumbo y decisiones

- `ROADMAP.md`: fases y tickets `EP-`. Se actualiza al cerrar cada ticket.
- `docs/decisiones.md`: decisiones del dueño (D-0XX), con fecha. No se contradicen sin él; si cambian, se marca "Reemplazada por".
- `docs/superpowers/specs/` y `plans/`: diseño y planes. Nada se implementa sin plan aprobado.
- `design-audit/maquetas/`: maquetas navegables (no se importan desde `src/`).

## Dónde está cada cosa

- `src/config.ts`: variables de entorno (se leen solo ahí) y constantes.
- `src/lib/ficha/`: el contrato único de la ficha. `esquema.ts` (Zod: ficha pública, solicitud del formulario, datos privados), `limpieza.ts` (teléfonos, mayúsculas, links), `d1.ts` y `cargar.ts` (lectura de D1 en el build), `vista.ts` (lo que usan las páginas). Para la ficha: `horario.ts` (filas y "abierto ahora"), `cobertura.ts` ("llega a tu ciudad"), `pedido.ts` (mensaje de WhatsApp), `textos.ts` (etiquetas de cada opción) y `nombre.ts` (nombre corto).
- `src/components/ficha/`: un componente por bloque de la ficha (`section[aria-labelledby]`). Si no hay dato, no hay sección.
- `src/islands/ahora.ts` (abierto ahora y el día de hoy), `pedido.ts` (armá tu pedido) y `barra-whatsapp.ts` (la barra de abajo): islas de la ficha.
- `migrations/`: tablas de D1. `docs/cloudflare-alta.md`: cómo crear los recursos en Cloudflare.
- `src/data/fichas-ejemplo.json`: fichas de prueba cuando no hay D1.
- `src/data/fichas-muestra.json` y `public/muestra/`: cuatro fichas de muestra inventadas con sus imágenes (D-014). Nunca salen en producción.
- `src/content/blog/`: notas del blog en Markdown; el nombre del archivo es la URL y `borrador: true` las deja fuera de producción. Cómo escribir una: README.
- `src/lib/busqueda/motor.ts`: buscador (Orama + sinónimos + corrector). `campos.ts` no importa nada de Node: lo usa el navegador.
- `src/lib/portadas/`: portadas con Satori + resvg.
- `src/data/rubros.ts`, `sinonimos.json`, `redes.ts`: lo que más se toca.
