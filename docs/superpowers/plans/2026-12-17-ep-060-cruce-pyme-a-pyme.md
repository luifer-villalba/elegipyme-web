# EP-060 · "Pymes que venden lo que esta pyme busca": plan

**Objetivo:** en el bloque "Pyme a pyme" de cada ficha, al lado de cada cosa que la pyme busca comprar, mostrar hasta 3 pymes del directorio que la venden, con link a su ficha. Cierra también EP-034.

**Decisión:** D-034.

## Reglas

- El cruce se hace en el build con el mismo buscador del sitio (sinónimos, raíces, corrector), una búsqueda por cada cosa de "Lo que busca".
- Solo coincidencias completas: todas las palabras de lo que busca. Si el buscador solo encuentra coincidencias parciales o "también te puede servir", no se muestra nada (mejor nada que una sugerencia que no viene al caso).
- Nunca la misma pyme. Las fichas de muestra solo se cruzan entre ellas; las reales, solo con reales.
- Hasta 3 por cosa buscada, en el orden del buscador (relevancia y después ficha más completa, D-009).
- Si no hay ninguna, la fila queda como antes: solo el texto. Nada de "Todavía no hay".

## Tareas

- [x] `src/lib/busqueda/cruce.ts`: `cruzar(socios: Socio[], dic: Sinonimos): Map<string, Cruce[]>` (clave: slug), con `Cruce = { busca: string; vendedores: { slug: string; nombre: string }[] }` y `MAX_VENDEDORES = 3`.
- [x] `src/lib/datos.ts`: `crucesDe(slug)` con el cálculo hecho una sola vez por build.
- [x] `src/components/ficha/PymeAPyme.astro`: cada fila de "Lo que busca" suma "Lo vende:" con links (`.chip`, 44 px) a las fichas.
- [x] `src/data/fichas-muestra.json`: el Estudio Contable Benítez busca uniformes y bocaditos, para que la muestra enseñe el cruce.
- [x] Pruebas `tests/cruce.test.ts`: encuentra al vendedor; no se cruza consigo misma; muestra no se mezcla con reales; parcial no cuenta; máximo 3; sin "busca" no hay entrada.
- [x] Cadena completa en verde; ROADMAP EP-060 y EP-034 en [x].
