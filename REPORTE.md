# Reporte del modo nocturno · 18/12/2026

(El reporte anterior quedó en la historia de git.)

## 1. Resumen

- La parte 1 del rediseño (base visual colorida y alegre) quedó hecha en `dev`: paleta violeta, amarilla y coral; Bricolage Grotesque en los titulares; botones, tarjetas y chips con sombras y radios grandes; rubros con colores vivos.
- Se sacaron las reglas automáticas de diseño (colores solo por tokens, contraste AA, 12 px). CLAUDE.md, README y D-043 ya hablan del rumbo nuevo.
- La cadena completa pasa: lint, check, 548 tests, build de 669 páginas y validate:build.

## 2. Qué se hizo

| Paso | Commit | Qué |
|---|---|---|
| Spec | 7aaf25c | `docs/superpowers/specs/2026-12-18-rediseno-parte-1-base-design.md` |
| Merge programado | — | La cadena pasó en un checkout limpio de dev, así que main pasó a 7aaf25c y se subieron main y dev. Fue un fast-forward con `git fetch . dev:main`, porque había trabajo sin commitear. |
| T1 Tokens y fuentes | 1188501 | Valores nuevos en `tokens.css`, tokens nuevos (`accion-claro`, `sol`, `coral`, `menta`, `rosa`), radios de 8 a 28 px, sombras y `@fontsource-variable/bricolage-grotesque`. |
| T3 Rubros | cb2abe1 | 18 colores vivos más su `claro` en `rubros.ts`. `colores.ts` y los SVG de muestra quedaron con la paleta nueva. |
| T2 Componentes | 3086641 | `.boton`, `.campo`, `.tarjeta`, `.chip`, titulares en 800 con `<b>` violeta y subrayado `sol`, volanta en píldora y filete amarillo. |
| T4 Reglas y docs | ada630a | Se borraron `check-tokens` y `check-contrast`, el script `lint:tokens` y su paso del CI. Se actualizaron CLAUDE.md, README, ROADMAP, el aviso en REBRAND y D-043. La guía visual pasó a `docs/direccion-visual.md`. |
| T5 Verificación | — | Cadena completa en verde. Capturas del primer pliegue a 390 y 1440 px en `ux-audit/capturas/despues-parte-1/` (inicio, buscar, rubros, alimentos, una ficha y sumate). Revisé a mano el inicio, la ficha y la portada de Instagram, y se ven bien. |
| T6 Cierre | (este commit) | ROADMAP, este reporte y la memoria. |

### Parte 2 · Inicio y búsqueda, "buscá de una"

| Paso | Commit | Qué |
|---|---|---|
| Spec y plan | 3e7537f | `docs/superpowers/specs/2026-12-18-rediseno-parte-2-inicio-busqueda-design.md` y su plan. |
| T1 y T2 | 5415500 | Inicio: hero con degradé violeta y manchas de color, titular "¿Qué estás **buscando?**", buscador en píldora blanca, fila "O elegí un rubro" con `PildoraRubro` ordenada por cantidad (en el celular se desliza de costado) y "Probá con" más chico. Pymes al azar suben debajo del hero y los pasos pasan a tarjetas. `/buscar` sin búsqueda muestra todos los rubros y "Probá con", y la isla los oculta al escribir. Sugerencias con radio grande y sombra. |
| T3 Verificación | (cierre) | Lint, check, 548 tests, build de 669 páginas y validate:build en verde. En 390×844 el buscador arranca en y=256 (objetivo: menos de 300) y la fila de rubros en y=437, adentro del primer pliegue. Capturas en `ux-audit/capturas/despues-parte-2/`. Corrección: la volanta ya no se estira a todo el ancho. |

### Parte 3 · La ficha

| Paso | Commit | Qué |
|---|---|---|
| Spec y plan | 9948b40 | `docs/superpowers/specs/2026-12-18-rediseno-parte-3-ficha-design.md`. |
| T1–T5 | (este commit) | Cada ficha toma el color de su rubro (`--rubro`, `--rubro-claro`). Cabecera: panel de color con el avatar montado sobre la portada, rubro en píldora, nombre en Bricolage y "Desde" y el lugar como chips. Cada bloque va en una tarjeta blanca sobre fondo gris con su ícono en un círculo del color del rubro (`TituloFicha.astro`). Al pie, "Otras pymes de {rubro}": hasta 4, primero las de la misma ciudad (`src/lib/otras.ts`, con 5 tests). |

### Parte 4 · Qué es Elegí Pyme (19/12)

| Paso | Commit | Qué |
|---|---|---|
| T1 | 6ad17f9 | `src/data/que-es.ts` (hechos y preguntas, escritos una sola vez) y `que-es` como slug reservado. |
| T2 | b52639d | JSON-LD de `/que-es`: `AboutPage`, `FAQPage`, `Dataset` y el mismo `Organization` del sitio. |
| T3 | 5f64b7d | Página `/que-es` y su entrada en el sitemap. |
| T4 | 5f738b5 | Links desde el pie, el inicio, `/prensa`, `llms.txt` y `llms-full.txt`. |
| Revisión | 5fd57ce | Arreglos de la revisión. |
| T5 Cierre | (este commit) | Cadena en verde: lint, check, 566 tests, build de 670 páginas y validate:build. D-044 y D-045 en `docs/decisiones.md`; dos filas nuevas en `docs/claims.md` ("directorio de pymes de Paraguay" y "cada ficha dice si es socia"). Capturas del primer pliegue de `/que-es` a 390 y 1440 en `ux-audit/capturas/despues-parte-4/` (sacadas en el cierre de la parte 6, con `libasound.so.2` bajada en `~/.cache/elegipyme-libs`). |

Espera al dueño: **la frase de "quién lo hace"** (D-045, por ejemplo "Elegí Pyme es un proyecto de Asomipymes"). Cuando la confirme, se suma a `docs/claims.md` y como pregunta en `src/data/que-es.ts`, y entra sola a la página, al JSON-LD y a `llms.txt`. También confirmar o cambiar D-044 y D-045, y mirar `/que-es` a 360 px.

### Parte 6 · Listados (19/12)

| Paso | Commit | Qué |
|---|---|---|
| T1 | 5f12e7d | `cssRubros`, `ciudadesDelRubro` y el rubro de cada compradora, con tests. |
| T2 | 831bd34 | Tarjeta de pyme con el color de su rubro: franja, marco del logo y punto. |
| T3 | e89a192 | Fila "Por ciudad" en el rubro, cabecera de color en rubro en ciudad y grillas sobre gris. |
| T4 | 1854184 | "Elegí un rubro" con píldoras en la ciudad (sin la grilla de rubros del final) y `/ciudad` con tarjetas. |
| T5 | 5fdbe10 | `/compran` con franja del rubro y etiquetas en su color claro; `/buscar` con `gap-4`. |
| Revisión | 63bb442 | Arreglos de la revisión. |
| T6 Cierre | (este commit) | Cadena en verde: lint, check, 573 tests, build de 670 páginas y validate:build. D-046 y D-047 en `docs/decisiones.md`. Capturas del primer pliegue a 390 y 1440 en `ux-audit/capturas/despues-parte-6/`. La grilla del inicio queda sobre blanco (anotado en la spec). |

Espera al dueño: confirmar o cambiar D-046 (rubros como píldoras arriba en cada ciudad) y D-047 (color del rubro en cada tarjeta).

## 3. Decisiones

- **Spec y plan de la parte 1 dados por aprobados.** El dueño aprobó el enfoque ("cambiar valores, no nombres de tokens") y después pasó a modo nocturno, que no deja preguntar.
- **Se mantienen los nombres de los tokens** (`accion`, `oliva`, `beige`…) aunque el color ya no coincida con el nombre. Cambiarlos obligaba a tocar cientos de archivos; se puede renombrar después.
- **El alto mínimo de 44 px queda** en `.boton`, `.campo` y `.chip`, aunque ahora sea solo una recomendación: no cuesta nada y sirve en el celular.
- **La guía visual va en `docs/direccion-visual.md`** y no en `ux-audit/`, porque `ux-audit/` no se commitea y CLAUDE.md la cita.
- **Los titulares van en un solo peso (800):** se dejó el estilo 300 + 800.

- **Parte 2 dada por aprobada** por "arrancá y hacelo de manera autónoma"; desde el 18/12 el dueño pidió que decida yo lo que falte aprobar y lo cuente al final.
- **Sin punto de color en las sugerencias:** el dato de rubro de la sugerencia es texto, y sumar el color agrandaba el índice. Quedó solo el estilo nuevo de la lista.
- **El subagente de T1 se cayó por contexto**, así que T1 y T2 las hice en la sesión principal en vez de lanzar otro.

- **Parte 3 aprobada por mí** (pedido del dueño). Sumé "Otras pymes de {rubro}" al pie: la ficha terminaba en un callejón sin salida.
- **El merge programado de esta tanda** movió main a 7f82d01 (partes 1 y 2) con la cadena en verde en un worktree limpio.

## 4. Hallazgos

- Astro 7 no arranca con el Node por defecto (22.23.3): pide 22.23.4 o más. Uso `~/.nvm/versions/node/v22.24.0/bin`.
- `tests/fichas-muestra.test.ts` compara los SVG de muestra con `colores.ts`. Se actualizaron los SVG; la aserción no se tocó.
- Los auditores de UX se caían porque leían capturas de página entera. Ahora se usan solo capturas del primer pliegue (quedó anotado en la memoria).

## 5. Qué falló

- La auditoría de UX se cortó a mitad (los 5 auditores se quedaron sin contexto) y la reemplazó el plan de rediseño.

## 6. Pendientes que esperan al dueño

1. ~~El merge programado corría `pnpm lint:tokens`~~: resuelto, el dueño aprobó el prompt nuevo sin ese paso.
2. Mirar la parte 1 en `dev` (o en main después del merge) y decir si el rumbo va.
3. Mirar las partes 2 (inicio y `/buscar`) y 3 (ficha). Siguen las partes 4 a 8; la próxima es "Qué es Elegí Pyme" con fuentes para IA.
4. Los commits T1 a T6 están en `dev` local, sin push: los sube el merge programado cuando se arregle el punto 1.

## 7. Cómo verificar

```sh
export PATH=$HOME/.nvm/versions/node/v22.24.0/bin:$PATH
pnpm lint && pnpm check && pnpm test && pnpm build && node scripts/validate-build.mjs
pnpm preview   # mirar /, /buscar/?q=joyas, /avans/ y /sumate/
```

Sin verificar: el modo oscuro (no existe todavía), las pantallas de `/admin` y `/sumate/cargar` con el estilo nuevo (no se miraron) y lectores de pantalla.
