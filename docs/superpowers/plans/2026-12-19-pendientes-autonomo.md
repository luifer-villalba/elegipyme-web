# Plan · Pendientes en modo autónomo (19/12/2026)

Pedido del dueño (19/12): "Hacé todo y de manera autónoma. Subí todo a git." Alcance: lo del ROADMAP que no depende del dueño. Las specs y planes de cada parte los apruebo yo, como en las partes 1 a 3 ("lo que falte aprobar, decidí vos y contame al final", 18/12).

Se trabaja directo en `dev` y se sube `dev` al terminar cada parte. `main` no se toca a mano (lo mueve el merge programado).

## Cómo se trabaja

- Cada parte del rediseño: un agente (opus) escribe la spec y el plan con el formato de la parte 3; después un agente (sonnet) por tarea chica la implementa y commitea; al cerrar la parte, un agente (sonnet) revisa el diff de la parte y los arreglos van a un agente nuevo.
- Cadena antes de cerrar cada parte: `pnpm lint && pnpm check && pnpm test && pnpm build && pnpm validate:build`.
- El avance va acá abajo y en `.superpowers/sdd/` (no se sube).

## Tareas

- [x] **F0a Panel valida antes de aprobar (EP-017).** Aprobar pasa la ficha por `fichaSchema`; si no pasa, no se aprueba y el panel dice qué campo falla. Con test.
- [x] **F0b Pruebas pendientes (EP-020).** Regla de privacidad de `validate:build` con un `dist/` de prueba; D1 con datos que no son JSON.
- [x] **P4 "Qué es Elegí Pyme" y fuentes para IA.** Spec, plan, tareas, revisión.
- [x] **P5 Factura por defecto.** Spec, plan, tareas, revisión.
- [x] **P6 Listados.** Spec, plan, tareas, revisión.
- [x] **P7 Blog.** Spec, plan, tareas, revisión.
- [x] **P8 Alta y panel con el estilo nuevo.** Spec, plan, tareas, revisión.
- [x] **P9 Modo oscuro.** Spec, plan, tareas, revisión.
- [x] **Cierre.** ROADMAP, REPORTE.md, memoria, push de `dev`.

## Fuera de alcance (del dueño)

EP-002 (recursos de Cloudflare), EP-082 (prender el alta), confirmar D-018 a D-041, EP-013 link privado (espera D-018), textos "pymes socias" (cuando entren pymes no socias), EP-050 a EP-053 (campaña), EP-063 (en pausa), EP-100 a EP-103 (después).

## Avance


- F0a: ya estaba hecho (acciones.ts valida con fichaSchema). F0b: 2fa7d25. P4: 0c6a032..98e3400. P6: 98e3400..6d9af0f. P8: 6d9af0f..f95382f. P5: f95382f..e92806d. P7: 2aa9aa5..60c0aa4.
- P9 Modo oscuro: hecho, commits 435b1cb..3a4d84a.
- P9 revisión y arreglos: hecho, commit d07e73a.
- Cierre: hecho, commit "Cierre del plan de pendientes: plan al día y REPORTE con main publicado" (el de esta línea).
