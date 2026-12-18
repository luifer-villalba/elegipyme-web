# EP-080 y EP-081 · Contador público y /prensa: plan

Decisión: D-039.

- [x] `src/lib/contador.ts`: `contarDirectorio(socios)` (pymes, socias, ciudades, rubros; sin las de muestra), `plural`, `volantaInicio` (dice "socias" solo si lo son, para cuando se abra el alta a todas).
- [x] Inicio: la volanta usa `volantaInicio` y arriba de la franja de hechos van pymes, ciudades y rubros.
- [x] `/prensa`: números, qué es (solo hechos de `docs/claims.md`), pymes por rubro, kit (logo SVG, datos abiertos, llms.txt). Slug reservado, sitemap y pie.
- [x] Sin contacto para medios ni capturas: no están confirmados (TODO en la página).
- [x] Pruebas en `tests/contador.test.ts`; cadena completa en verde; captura a 360 px.
