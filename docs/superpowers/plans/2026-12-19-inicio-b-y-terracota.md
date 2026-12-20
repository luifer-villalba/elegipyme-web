# Plan: inicio más liviano (versión B) y terracota en lugar del violeta

Aprobado por el dueño el 19/12/2026. Eligió la versión B de la revisión del inicio (`.ux-review/inicio/review.md`, maqueta "Inicio de Elegí Pyme: antes y después") y la terracota en todo el sitio, incluido el modo oscuro.

## Reglas para todas las tareas

- Se trabaja en la rama `dev`, con un commit por tarea. No se hace push.
- Todo va en español con voseo. Valen CLAUDE.md, `docs/claims.md` y las palabras prohibidas.
- Cada tarea corre `pnpm lint && pnpm check && pnpm test && pnpm build && pnpm validate:build` y las e2e (`LD_LIBRARY_PATH=$HOME/.cache/elegipyme-libs`). Las salidas se leen con `tail`.
- No se aflojan pruebas. Si una prueba controla el violeta a propósito (contraste, colores), se actualiza al valor nuevo y se dice en el informe.
- Mobile-first a 360 px, en claro y en oscuro.

## T1. Terracota en lugar del violeta

Valores, con el contraste ya calculado:

| Token | Claro | Oscuro |
|---|---|---|
| `--color-accion` (botones con texto blanco) | `#AD4325` (5,82:1 con blanco) | igual |
| `--color-accion-hover` | `#8F361D` | igual |
| `--color-accion-texto` (links, `<b>` del titular, foco) | `#AD4325` (5,37:1 sobre papel) | `#F29A7E` |
| `--color-accion-claro` | `#FBECE5` | una terracota oscura que dé AA con `--color-texto` (por ejemplo `#3A2219`, a calcular) |
| `--color-accion-sobre-oscuro` | `#F29A7E` | igual |
| `--color-banda` (hero, llamados, pie) | queda `#16132B` | pasa de violeta profundo a una terracota muy oscura (por ejemplo `#2A1A15`, a calcular) |

- El degradé del hero en la maqueta va de `#5A2414` a `#1E1512`. Si el hero hoy usa un degradé violeta, pasa a ese.
- Hay que buscar todos los violetas fijos: `#5B2EEA`, `#4820C9`, `#A48BFF`, `#E9E3FF`, `#2C2356`, `#2A2257` y `#3A3370`, también en minúscula y en `rgb()`. Pueden estar en `src/`, `public/`, `functions/`, `colores.ts` (Satori y QR) y los avatares de iniciales. Si una pieza impresa ya distribuida (QR, cartel) usa el violeta, el impreso no cambia y se anota.
- No cambian `marca` ni los colores de los rubros. La terracota queda cerca de Alimentos (`#C2410C`): se anota, no se toca.
- Hay que actualizar `docs/direccion-visual.md` y los comentarios de `tokens.css` que dicen "violeta".
- El test de contraste de tokens tiene que seguir pasando en los dos modos.

## T2. Inicio versión B

En `src/pages/index.astro`:

- Hero: volanta, "¿Qué estás **buscando?**" y el buscador. Debajo, una línea chica con los pasos ("1 Buscá · 2 Elegí la pyme · 3 Escribile por WhatsApp") y los chips "Probá con". Salen del hero las píldoras de rubro y el contador (`FranjaHechos`).
- "Al azar": 2 pymes en lugar de 4, con el botón "Mostrame otras".
- Sale la sección "Así de directo… en tres pasos", porque queda resumida en el hero.
- "¿Ya sabés el rubro?": una fila de 6 tiles que se desliza de costado y el link "Los 18" (o el número real) a `/rubro`.
- Siguen igual el llamado de pedidos y el de Sumate. Si después de sacar todo eso quedan dos llamados juntos con el mismo fondo, se separan por superficie.
- Si queda sin usar alguna constante de `config.ts` (`LO_MAS_BUSCADO`, `RUBROS_INICIO`, `SOCIOS_AL_AZAR`), se ajusta o se borra.
- Las e2e del inicio se ajustan a lo que quedó.

## T3. Cierre

- D-055 en `docs/decisiones.md`: la terracota reemplaza al violeta (cambia D-043 en el color de acción) y el inicio queda en la versión B.
- ROADMAP, ticket EP-108.
