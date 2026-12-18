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

## 3. Decisiones

- **Spec y plan de la parte 1 dados por aprobados.** El dueño aprobó el enfoque ("cambiar valores, no nombres de tokens") y después pasó a modo nocturno, que no deja preguntar.
- **Se mantienen los nombres de los tokens** (`accion`, `oliva`, `beige`…) aunque el color ya no coincida con el nombre. Cambiarlos obligaba a tocar cientos de archivos; se puede renombrar después.
- **El alto mínimo de 44 px queda** en `.boton`, `.campo` y `.chip`, aunque ahora sea solo una recomendación: no cuesta nada y sirve en el celular.
- **La guía visual va en `docs/direccion-visual.md`** y no en `ux-audit/`, porque `ux-audit/` no se commitea y CLAUDE.md la cita.
- **Los titulares van en un solo peso (800):** se dejó el estilo 300 + 800.

## 4. Hallazgos

- Astro 7 no arranca con el Node por defecto (22.23.3): pide 22.23.4 o más. Uso `~/.nvm/versions/node/v22.24.0/bin`.
- `tests/fichas-muestra.test.ts` compara los SVG de muestra con `colores.ts`. Se actualizaron los SVG; la aserción no se tocó.
- Los auditores de UX se caían porque leían capturas de página entera. Ahora se usan solo capturas del primer pliegue (quedó anotado en la memoria).

## 5. Qué falló

- La auditoría de UX se cortó a mitad (los 5 auditores se quedaron sin contexto) y la reemplazó el plan de rediseño.

## 6. Pendientes que esperan al dueño

1. **El merge programado todavía corre `pnpm lint:tokens`, que ya no existe**, así que va a fallar y no va a mergear. Hay que sacar ese paso del prompt programado: `pnpm lint && pnpm check && pnpm test && pnpm build && node scripts/validate-build.mjs`.
2. Mirar la parte 1 en `dev` (o en main después del merge) y decir si el rumbo va.
3. Partes 2 a 8 del rediseño: falta aprobar la spec de cada una. La siguiente es la 2, inicio y búsqueda "buscá de una".
4. Los commits T1 a T6 están en `dev` local, sin push: los sube el merge programado cuando se arregle el punto 1.

## 7. Cómo verificar

```sh
export PATH=$HOME/.nvm/versions/node/v22.24.0/bin:$PATH
pnpm lint && pnpm check && pnpm test && pnpm build && node scripts/validate-build.mjs
pnpm preview   # mirar /, /buscar/?q=joyas, /avans/ y /sumate/
```

Sin verificar: el modo oscuro (no existe todavía), las pantallas de `/admin` y `/sumate/cargar` con el estilo nuevo (no se miraron) y lectores de pantalla.
