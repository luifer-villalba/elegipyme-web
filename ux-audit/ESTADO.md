# Estado de la auditoría UX/UI · Elegí Pyme

- Inicio: 2026-12-17 · Repo: `elegipyme-web` · Rama: `dev` · Modo: normal
- Línea base `git status --porcelain` al empezar: vacía (árbol limpio). Al terminar, lo único nuevo debe ser `ux-audit/`.
- Fase actual: **2** (fase 1 hecha: 01-usuarios-y-criterios.md, DECIDIDO SIN EL USUARIO, revisable) (checkpoint 0 respondido; modo AUTÓNOMO desde acá).
- Modo: **autónomo** (elegido por el dueño). Las decisiones por defecto se marcan «DECIDIDO SIN EL USUARIO, revisable».

## Pedido original
"Toda la app es horrible y vieja, cada cosa es peor la UI. La ficha de pyme es triste, parece una página del 2015." Pidió muchas preguntas de opción múltiple.

## Alcance
Toda la app (sitio público + /sumate/cargar + /admin), con foco en la ficha `/[slug]`.

## Restricciones que vienen del repo (no negociables sin el dueño)
- CLAUDE.md "Diseño sobrio": sin pasteles, sin degradés, sin emojis, sin borde izquierdo de color; rojo de marca solo en logo y sello.
- Radios 4–8 px, Manrope, controles ≥ 44 px, texto ≥ 12 px, contraste AA (chequeado por CI), colores solo por tokens.
- JS mínimo (islas chicas). Nada de relleno: sin dato, no hay bloque.
- REBRAND.md: se descartaron scroll reveal, islas Preact, radios de píldora y fotos de producto.

## Decisiones tomadas en esta auditoría
- **CAMBIO DE RUMBO VISUAL (dueño, 2026-12-17):** se deja el "diseño sobrio". Quiere moderno, colorido y alegre. Esto CONTRADICE CLAUDE.md "Diseño sobrio" y REBRAND.md (segunda vuelta). Los hallazgos lo citan como «CONTRADICE DECISIÓN PREVIA, aprobado por el dueño en el checkpoint 0»; el CLAUDE.md lo actualiza el dueño aparte.
- Se habilitan: radios grandes y píldoras, más color de rubro, movimiento sutil (con prefers-reduced-motion), sombras, degradés, ilustraciones, emojis en la UI, modo oscuro.
- Se mantienen (no se discutieron y son de accesibilidad/datos): contraste AA, controles ≥ 44 px, texto ≥ 12 px, colores solo por tokens, nada de relleno, datos privados, JS mínimo.
- Backlog en formato de tickets EP- para ROADMAP.md, pero dentro de ux-audit/ (el skill no edita archivos existentes). IDs UX-001… con columna "EP propuesto".
- Publicar artifacts privados: sí.

## Respuestas del dueño (checkpoint 0)
1. Qué molesta de la ficha: todo pesa igual · colores apagados · tipografía sin fuerza · poca imagen (las 4).
2. Referencia: "no sé".
3. Reglas a aflojar: TODAS ("no quiero diseño sobrio, quiero moderno") + radios, color de rubro, movimiento, sombras.
4. Prioridad: ficha · inicio y buscador · rubros y ciudades · alta y panel (todas; la ficha es el foco).
5. Personalidad: **colorida y alegre**.
6. Paleta: **nueva** (terracota y beige pueden irse).
7. Arriba de la ficha en el celular: fotos grandes · logo y nombre enormes · abierto ahora + WhatsApp · lo que vende.
8. Capturas: sí, servir dist/ local y capturar con Playwright.
9. Tipografía: que la auditoría proponga 2–3 combinaciones.
10. Ficha sin fotos: **color fuerte del rubro + ilustración grande del rubro + logo encima**.
11. Habilitar además: degradés · ilustraciones · emojis · modo oscuro.
12. Ritmo: **autónomo**.
13. Backlog: tickets EP- en ROADMAP (ver decisión arriba).
14. Artifacts: sí.
15. Entrada a la ficha: **Google / IA** y **buscador del sitio** (no QR ni link de WhatsApp como principal).

## Pendientes
- Si el dueño acepta: servir `dist/` con un servidor estático local y sacar capturas con el Chromium de Playwright ya instalado (390 y 1440 px).

## Plan de ejecución autónoma (subagentes, uno por tarea chica)
Fase 2 en paralelo (sonnet), cada uno escribe `ux-audit/parciales/<zona>.md`:
- [ ] A ficha → H-001…H-039, F-01…F-09
- [ ] B inicio, buscador, layout → H-040…H-069, F-10…F-19
- [ ] C rubros, ciudades, compran, 404, prensa → H-070…H-089, F-20…F-29
- [ ] D sumate, cargar, admin → H-090…H-119, F-30…F-39
- [ ] E sistema de diseño y a11y global → H-120…H-139, F-40…F-49
Después: unir en 02-hallazgos.md (yo) → 03-priorizacion.md → dirección visual + mockups (un agente por mockup) → 04-backlog → INFORME → verificación → artifacts.
Capturas: servidor `python3 -m http.server 4399` sobre dist/ (local); Chromium de Playwright con libasound extraída en el scratchpad (no se instaló nada en el sistema).

## 18/12/2026: la auditoría se corta y se pasa a implementar
- Los 5 auditores de la Fase 2 se cayeron porque se les llenó el contexto. No dejaron parciales.
- El dueño pidió dejar de auditar y arreglar: "desarmá todas las reglas de diseño… SOLUCIONAME esto". La auditoría queda cortada en la Fase 2. `direccion-visual.md` pasa a ser la base del rediseño.
- Respuestas del dueño:
  - Factura: **por defecto** (sí marcado en el alta; si no factura, lo tiene que justificar). El sitio dice "casi todas facturan" con el número real.
  - Posts: **blog del sitio** (notas de Elegí Pyme).
  - Chequeos de diseño del CI: **se sacan todos** (también AA, 44 px y 12 px).
  - Se trabaja **directo en dev**.
