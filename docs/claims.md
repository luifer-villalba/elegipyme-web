# Lo que el sitio puede afirmar

Si un texto, una franja o un JSON-LD dice algo que no está acá, no se publica.
Para sumar un hecho, primero va acá con su fuente.

## Confirmados

| Hecho | Dónde se ve | Fuente |
|---|---|---|
| Los socios son empresas socias de Asomipymes | Sello, volanta del inicio, rubros | La planilla de socios de Asomipymes |
| Se le escribe a la pyme directo por WhatsApp, sin intermediarios | Hero, pasos, franja de hechos | El botón abre `wa.me/<número del socio>` |
| No hace falta registrarse | Pasos, franja de hechos | El sitio no tiene cuentas |
| El mensaje llega con "Hola, te encontré en Entre Pymes" | `/sumate` | `MENSAJE_WHATSAPP` en `src/config.ts` |
| Reemplazada por la fila de D-015 (gratis para siempre, para cualquier pyme): «La ficha es gratis para los socios» ya no se usa | — | D-015 |
| Link corto, QR y cartel A5 para imprimir | `/sumate`, ficha | `/[slug]`, `/[slug]/qr.*`, `/[slug]/cartel` |
| El buscador entiende sinónimos y sugiere si le errás a una letra | Pasos, `/sumate` | `src/lib/busqueda/motor.ts`, `sinonimos.json` |
| Entre Pymes es gratis para siempre, para cualquier pyme | Inicio, `/sumate`, pie, `llms.txt`, datos abiertos, JSON-LD del sitio | D-015 (decisión del dueño, 2026-12-17) |
| Los datos públicos del directorio son abiertos (CC BY 4.0) | `llms.txt`, `/datos/fichas.json`, pie | D-016 |
| Cantidad de socios y de pymes por rubro y por ciudad | Volanta y contador del inicio, rubros, ciudades, `/prensa` | Se cuenta en el build |
| Cuántas pymes dan factura | Contador del inicio, `/prensa` | Se cuenta en el build; lo declara la pyme en el alta y lo revisa Asomipymes antes de publicar |
| Lo que se carga se revisa antes de publicarse | `/sumate`, `/sumate/cargar`, `/que-es` | Spec de alta (2026-12-16): toda solicitud queda pendiente hasta que el dueño la aprueba |
| Cualquiera puede cargar una pyme, sea suya o una que conozca | `/sumate`, `/sumate/cargar`, `/que-es` | Plan del 2026-12-19 (pedido del dueño, "como Google Maps"): el alta pregunta "¿Es tu negocio?" y acepta "No, la conozco" |
| Quien es dueño de un negocio puede pedir un cambio o la baja de su ficha | Ficha ("¿Es tu negocio?"), `/pedir-cambio`, `/que-es` | Plan del 2026-12-19: el pedido llega al panel y la baja se hace con Rechazar |
| La cédula o el RUC no se publican | `/sumate/cargar` | Viven en la tabla `privados` de D1; `validate:build` frena si aparecen en `dist/` |
| Cargar la ficha lleva unos 10 minutos | `/sumate/cargar` | Spec de alta (2026-12-16), estimación del formulario de 6 pasos |
| Es un directorio de pymes de Paraguay | `/que-es`, pie y franja de hechos, `llms.txt`, JSON-LD del sitio y de `/que-es` | D-044; el sitio solo publica pymes de Paraguay |
| Cada ficha dice si la pyme es socia de Asomipymes | `/que-es`, `llms.txt`, JSON-LD de `/que-es` | El sello de la ficha (campo `socia` de la ficha pública) |

## A confirmar (no se publica)

- Plazo entre el formulario y la ficha publicada.
- Dónde se publica un pedido y quién lo ve.
- Qué verifica Asomipymes de un socio (RUC al día, local real, etc.).
- Mensajes recibidos vía Entre Pymes o testimonios de socios.
- Los términos más buscados (hoy "Probá con" es una lista fija).

## No usar

- "Verificado", "garantizado", "confiable" o "recomendado": nada lo respalda.
  Excepción: la marca "Verificada" de D-011 (confirmada por el dueño el 2026-12-17), solo en una ficha cuyo dueño confirmó RUC o cédula y que existe. No se usa como adjetivo suelto. Desde D-053 el alta no pide RUC ni cédula: cómo se verifica queda a definir por el dueño.
- "Lo más buscado" mientras la lista no salga de la analítica.
- "Sin comisión": no está confirmado cómo trabaja cada socio.
