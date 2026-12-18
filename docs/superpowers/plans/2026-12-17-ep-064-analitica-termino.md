# EP-064 · Analítica: slug + término buscado: plan

**Objetivo:** saber qué servicio buscaba la gente cuando escribió a una pyme, sin datos personales. Decisión: D-038.

## Tareas

- [x] `cortarTermino(termino)` en `src/lib/analitica.ts` (trim + 100 caracteres), usado también por la búsqueda sin resultados.
- [x] `tarjetaHtml(..., { termino })`: con término, el link a WhatsApp suma `data-termino` y "Ver ficha" pasa a ser el evento `ficha` (slug, origen, término). Sin término, la tarjeta queda igual que `TarjetaSocio.astro`.
- [x] La isla del buscador pasa lo buscado; el clic de `Base.astro` manda `termino` a Zaraz.
- [x] Pruebas en `tests/analitica-termino.test.ts`; cadena completa en verde.
