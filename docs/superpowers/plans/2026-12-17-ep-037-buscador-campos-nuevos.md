# EP-037 · Buscador con los campos nuevos y desempate por ficha más completa

**Spec:** `docs/superpowers/specs/2026-12-16-alta-de-pymes-design.md` (D-009: a igual relevancia, primero la ficha más completa; solo desempate).

## Decisiones

- Campo indexado nuevo `extra` (peso 2): lo más pedido, los nombres de los precios, las certificaciones y los rubros secundarios. Pesa menos que productos (8) y más que la descripción (1).
- **No** se indexa `busca` (lo que la pyme quiere comprar): si alguien busca "harina", quiere quien la vende, no quien la compra. Eso va en EP-061.
- Campo nuevo `completitud` (número, no se indexa): 3 destacable, 2 completa, 1 lista, 0 sin nivel. Sale del `nivel` guardado en D1 (que ya se calcula al recibir y al editar), no se recalcula en el build: `calcularNivel` exige imágenes del dominio de R2 y las de muestra no lo son. Por eso `Socio` suma `nivel`.
- Desempate: los puntajes se comparan redondeados a 4 decimales; si son iguales, gana más completitud; después el id (como hasta ahora).

## Tarea única

1. Pruebas (rojo): `extra` en `aDocumento`; "busca" no se indexa; dos documentos con el mismo texto y distinta completitud salen el más completo primero aunque su id sea mayor.
2. `campos.ts`, `documento.ts`, `motor.ts` (dos `sort`).
3. Cadena completa; ROADMAP EP-037 [x]; commit.
