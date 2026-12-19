# 00 · Contexto del producto · Elegí Pyme

## Qué es
Directorio (red) de pymes paraguayas: quien busca encuentra la pyme y le escribe por WhatsApp. Ángulo actual: pyme a pyme primero, después el público general (D-002). Gratis para siempre (D-015). Alta por formulario público con aprobación del dueño (D-001, D-005).

## Stack frontend
- Astro 7 estático + Tailwind 4 (paleta de Tailwind anulada, solo tokens de `src/styles/tokens.css`).
- Componentes de clase en `src/styles/global.css`: `.boton`, `.boton-principal`, `.boton-whatsapp`, `.boton-secundario`, `.campo`, `.tarjeta`, `.chip`, `.titulo-seccion`, `.titular/.h1/.h2/.bajada`, `.filete`, `.banda-oscura`, `.volanta`.
- Islas de JS vanilla en `src/islands/` (buscador Orama, ficha: ahora, pedido, barra WhatsApp; formulario; panel).
- Imágenes: portadas generadas con Satori + resvg. Manrope self-hosted. Sin dark mode, sin i18n (es-PY voseo).
- Chequeos propios: `lint:tokens` (tokens + contraste AA), `validate:build`, Vitest, Playwright E2E.

## Inventario de pantallas
| Ruta | Archivo | Propósito |
|---|---|---|
| `/` | `src/pages/index.astro` | Inicio: hero oscuro con buscador, rubros, pymes al azar, llamados |
| `/buscar` | `src/pages/buscar.astro` | Resultados del buscador (al escribir) y filtros |
| `/rubro`, `/rubro/[rubro]` | `src/pages/rubro/*` | Rubros y listado por rubro (portada con color y trama) |
| `/ciudad/...` | `src/pages/ciudad/*` | Páginas por ciudad y ciudad+rubro (SEO) |
| `/compran/...` | `src/pages/compran/*` | Lo que compran las pymes (pyme a pyme) |
| **`/[slug]`** | `src/pages/[slug]/index.astro` + `src/components/ficha/*` | **Ficha de la pyme** (foco) |
| `/[slug]/cartel`, `/stickers` | `src/pages/[slug]/*` | Kit imprimible con QR |
| `/sumate` | `src/pages/sumate.astro` | Venta de la ficha gratis |
| `/sumate/cargar` | `src/pages/sumate/cargar.astro` + `src/islands/formulario/*` | Formulario de alta por pasos |
| `/admin` | `src/pages/admin/index.astro` + `src/islands/panel/*` | Panel del dueño: cola y revisión |
| `/prensa`, `/404` | `src/pages/*` | Prensa y error |

## Flujos principales
```mermaid
flowchart LR
  A[Inicio] -->|escribe| B[Buscar]
  A --> R[Rubros] --> RR[Rubro] --> F
  B --> F[Ficha /slug]
  F -->|WhatsApp / Llamar / Cómo llegar| X((Contacto fuera del sitio))
  F --> K[Pasá el dato: link, QR, cartel]
  S[Sumate] --> C[Cargar ficha: pasos] --> P[Admin: revisar] -->|Aprobar + Deploy Hook| F
```

## La ficha hoy (estructura)
`src/pages/[slug]/index.astro:51-110`: columna única `max-w-3xl`. Cabecera (portada 5:2, logo superpuesto, rubro, nombre `text-3xl`, frase, marcas, botón WhatsApp y 3 botones grises) y después una pila de secciones con el mismo esquema: `titulo-seccion` + `mt-10` + `.tarjeta` blanca. Bloques: Qué ofrece, Ahora mismo, Armá tu pedido, Trabajos, Pyme a pyme, Cómo comprar, Horarios y dónde, Confianza, Pasá el dato.

## Sistema de diseño
Tokens cálidos (papel `#F5F3EE`, tinta `#1C1F23`, terracota `#B3431F`, verde WhatsApp `#1E6B47`), escala tipográfica fluida, radios 4/6/8. Bien controlado por CI. Identidad propia: color y trama por rubro (`TileRubro`, `TramaRubro`).

## Auditorías y decisiones previas
- `REBRAND.md`: rebrand "Directo a la pyme" + segunda vuelta tomando el método de mamiru-web (titulares en dos pesos, secciones por superficie). Descartado: scroll reveal, Preact, píldoras, fotos de producto.
- `docs/decisiones.md`: D-001 a D-041 (alta, SEO, búsqueda, formulario, panel, kit, cruces, filtros, mapa).
- `design-audit/maquetas/` (ficha, cargar, admin): maquetas de la fase de alta, base de la ficha actual.
- No hay auditoría UX previa (`ux-audit/` no existía).

## Primeras señales (sin calificar todavía)
- La ficha no aplica la regla propia "las secciones se separan por superficie": todo es `mt-10` sobre el mismo fondo (`src/components/ficha/QueOfrece.astro:22`, `AhoraMismo.astro:26`, `Confianza.astro:20`).
- El nombre de la pyme usa `text-3xl md:text-4xl` a mano (`src/components/ficha/Cabecera.astro:41`), contra la regla "nada de text-4xl a mano".
- Los productos son pastillas `rounded-full bg-gris` (`QueOfrece.astro:29`), radio de píldora que REBRAND descartó.
- Todas las secciones pesan igual: mismo rótulo, misma tarjeta blanca con borde. No hay jerarquía ni ritmo.
