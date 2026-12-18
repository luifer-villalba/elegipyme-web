# EP-061 · "Pymes que buscan lo que vendés": plan

**Objetivo:** que quien vende encuentre a las pymes que buscan comprar. Decisión: D-035.

## Tareas

- [x] `src/lib/busqueda/cruce.ts`: `loQueCompran(socios): Compradora[]` (`{ slug, nombre, ciudad?, busca }`), solo las que cargaron "Lo que busca".
- [x] `src/pages/compran/[...indice].astro`: una sola página `/compran`, que existe solo si hay alguna (patrón de `/ciudad`). Cada pyme con link a su ficha, su ciudad y lo que busca.
- [x] `compran` en `SLUGS_RESERVADOS`; `/compran` en el sitemap (sin muestra) y en el pie si existe.
- [x] La ficha enlaza a `/compran` desde "Lo que busca".
- [x] Prueba en `tests/cruce.test.ts`; cadena completa en verde; revisión a 360 px.
