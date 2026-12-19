# 01 · Usuarios y criterios

Fuente: docs del repo (spec del alta, D-001…D-041, REBRAND.md) + respuestas del dueño en el checkpoint 0 (ESTADO.md). Roles reales del producto; no se inventaron roles. Frecuencias y alcances que no dio el dueño van como SUPUESTO.

## Proto-personas

### P1 · Compradora pyme ("Laura, compras de una pyme")
- Busca proveedor para su negocio (imprenta, contador, insumos). Ángulo principal D-002.
- Llega desde **Google/una IA** o desde el **buscador del sitio** (respuesta 15), casi siempre en el celular.
- Quiere saber en 10 segundos: ¿hacen lo que necesito?, ¿me sirve a mí (llega a mi ciudad, factura)?, ¿me puedo fiar?, ¿cómo le escribo? (spec, línea 42).
- Frustración: fichas que parecen abandonadas o "de 2015" → desconfía y vuelve a Google.
- Nivel técnico: medio. Usa WhatsApp todo el día.

### P2 · Persona del público ("Don Ramón busca un electricista")
- Llega desde Google con una necesidad concreta. Celular, poca paciencia, quizás datos móviles.
- Necesita: el botón de WhatsApp, si está abierto, dónde queda. Lee poco.

### P3 · Dueña de pyme que se suma ("Rosa, panadería")
- Entra a /sumate desde una invitación (siembra D-013), carga su ficha en /sumate/cargar desde el celular.
- Quiere que su ficha "se vea linda" para compartirla; si se ve pobre, no la comparte (objetivo de la fase 2: "una ficha que den ganas de compartir").
- Nivel técnico: bajo a medio. Logo obligatorio (D-003) es la valla más alta.

### P4 · El dueño (aprobador)
- Revisa y aprueba en /admin, solo, en olas (D-010). Escritorio o celular. Necesita velocidad y claridad.

## Tareas críticas
| # | Tarea | Persona | Pantallas | Criterio de éxito |
|---|---|---|---|---|
| T1 | Entender en 10 s qué hace la pyme y si confiar | P1, P2 | Ficha | En el primer pliegue a 390 px se ve: qué vende (imagen o productos), identidad clara, si está abierta y el botón de WhatsApp |
| T2 | Contactar por WhatsApp | P1, P2 | Ficha | El CTA es lo más visible de la pantalla y está siempre a mano |
| T3 | Buscar un rubro/producto y elegir entre resultados | P1, P2 | Inicio, /buscar | Los resultados se distinguen a primera vista (logo, rubro, ciudad, abierto) y se elige sin abrir 5 fichas |
| T4 | Explorar por rubro o ciudad | P1, P2 | /rubro, /ciudad, /compran | Cada listado se ve con identidad propia y deja comparar pymes |
| T5 | Ver qué compra/busca otra pyme (pyme a pyme) | P1 | Ficha (Pyme a pyme), /compran | El bloque pyme a pyme se reconoce como oportunidad de venta |
| T6 | Cargar la ficha propia | P3 | /sumate, /sumate/cargar | Termina sin abandonar; la vista previa le da ganas de enviar |
| T7 | Revisar y aprobar una ficha | P4 | /admin | Aprobar en un toque con todo a la vista |
| T8 | Compartir la ficha propia | P3 | Ficha (Pasá el dato), kit | Encuentra link, QR y cartel sin buscar |

## Severidad
- **S1 Crítico:** bloquea la tarea o causa pérdida de datos o dinero.
- **S2 Alto:** frustración fuerte, errores frecuentes, abandono probable.
- **S3 Medio:** fricción, lentitud, confusión recuperable.
- **S4 Bajo:** cosmético o de pulido.

Nota de esta auditoría: el dueño marcó la **apariencia vieja/triste** como el problema central. Una apariencia que hace desconfiar en el primer pliegue de la ficha (T1) se califica S2 (abandono probable hacia Google), no S4 cosmético.

## Esfuerzo
XS (< 1 h) · S (medio día) · M (1–2 días) · L (3–5 días) · XL (> 1 semana).
