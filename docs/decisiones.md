# Decisiones del dueño

Lo que decidió el dueño y no se vuelve a discutir sin él. Una por línea de tabla, con fecha. Si una decisión cambia, no se borra: se marca "Reemplazada por D-0XX" y se agrega la nueva.

## 2026-12-16 · Alta de pymes y ficha nueva

Spec: `docs/superpowers/specs/2026-12-16-alta-de-pymes-design.md`.

| # | Decisión | Por qué |
|---|---|---|
| D-001 | Puede cargarse **cualquier pyme paraguaya**, no solo socias de Asomipymes. Las socias llevan sello. | Más alcance; el objetivo es que crezca y llegue a la prensa. |
| D-002 | El ángulo es **pyme a pyme primero, después el público general**. La ficha suma "Le vendo a", "Lo que busco" y factura. Reemplaza el ángulo "Directo a la pyme" de `REBRAND.md` como eje del producto (el copy actual sigue valiendo para el consumidor). | "Que nos ayudemos entre todos": que las pymes se compren entre ellas. |
| D-003 | **Logo obligatorio**. Sin logo no se envía la ficha. | "Hasta con IA se puede hacer"; una ficha sin logo parece abandonada. |
| D-004 | **Se arranca de cero**: no se migra el CSV de socios. Todas las fichas entran por el formulario. | Datos limpios y una sola fuente. |
| D-005 | **Sin edición propia** al principio. El dueño edita cualquier ficha desde el panel desde el día uno. | Lanzar antes; la edición por link llega después. |
| D-006 | Fotos de trabajos **recomendadas, no obligatorias** (mín. 2 para "Completa"). | Logo + fotos obligatorias suben mucho el abandono. |
| D-007 | **Sin "logo con iniciales"** automático. El formulario ayuda con Canva, texto para IA y foto del cartel. | Vaciaría de sentido el logo obligatorio. |
| D-008 | Se acepta **RUC o cédula**. *Reemplazada por D-053.* | Que entre también quien recién empieza. |
| D-009 | A igual relevancia en el buscador, **primero la ficha más completa**. Solo desempate. | Motiva a completar sin ranking público. |
| D-010 | **No se promete plazo de revisión**: "La revisamos y te avisamos por WhatsApp". | El dueño aprueba solo y las altas van a llegar en olas. |
| D-011 | **Dos marcas separadas**: "Socia de Asomipymes" (es socia) y "Verificada" (el dueño confirmó RUC/cédula y que existe; para cualquier pyme). | Que el sello de socia no prometa calidad. |
| D-012 | **Todo en Cloudflare** (Pages, Functions, D1, R2, Turnstile, Access) + Resend para emails. Aprobación con panel propio y avisos. | Un solo proveedor, gratis, aguanta un pico de lanzamiento. |
| D-013 | **Siembra silenciosa** antes del lanzamiento: formulario por invitación (socias primero) hasta ~200 fichas aprobadas. Recién ahí prensa. | Lanzar con pocas fichas mata la nota. |
| D-014 | **Se adelanta la fase 2 (la ficha genial) antes del formulario**, con cuatro fichas de muestra inventadas que nunca salen en producción. | El dueño quiere ver y mostrar la cara del sitio antes; las 200 fichas actuales tienen muy pocos datos para lucirlo. |

## 2026-12-17 · SEO y agentes IA

Spec: `docs/superpowers/specs/2026-12-17-seo-y-agentes-ia-design.md`.

| # | Decisión | Por qué |
|---|---|---|
| D-015 | Elegí Pyme es **gratis para siempre, para cualquier pyme**. Se afirma en el sitio y en los datos. | Que sea *el* directorio; lo repiten Google, las IA y la prensa. |
| D-016 | **Datos abiertos con licencia CC BY 4.0** y, por ahora, solo "que nos lean": archivos estáticos (`llms.txt`, `fichas.json`, `.md` por ficha) y páginas por ciudad. El servidor MCP y la carga por agentes, después. | Cada cita es difusión para las pymes; todo estático, gratis y sin servidor. |

Confirmadas por el dueño el 2026-12-17, con la frase "Gratis para siempre, para cualquier pyme". Ese día también confirmó que la marca "Verificada" de D-011 se mantiene (excepción anotada en `docs/claims.md`).

## 2026-12-17 · Búsqueda al escribir

| # | Decisión | Por qué |
|---|---|---|
| D-017 | Los buscadores del inicio, los rubros y la 404 muestran **sugerencias mientras escribís** (hasta 6 pymes, como mamiru-web) y aceptan **pedazos de la última palabra** ("joy" → joyas). `/buscar` sigue con palabras enteras ("aro" no trae Aromita). | Que no haya que tocar "Buscar"; el dueño lo pidió así. |

## 2026-12-17 · Formulario de alta (fase 1B): propuestas al dueño

Plan: `docs/superpowers/plans/2026-12-17-fase-1b-formulario.md`. Las tomó Claude al armar el formulario; **esperan que el dueño las confirme o las cambie**.

| # | Propuesta | Por qué |
|---|---|---|
| D-018 | **"Seguir después" con link privado se posterga.** El borrador, el logo y las fotos quedan guardados en el navegador de la persona; si vuelve desde el mismo celular, sigue donde estaba. | El link pide guardar borradores en el servidor (tabla, vencimiento, otro endpoint). Se suma después sin rehacer nada. |
| D-019 | **El formulario no pide** mapa, portada, foto de quién está detrás, preguntas frecuentes, certificaciones, catálogo, capacidad, pedido mínimo ni tiempo de entrega. La dirección va como texto. | Menos pasos, menos abandono. Se completan desde el panel o en una edición futura. |
| D-020 | El botón **"¿Te trabaste? Escribinos por WhatsApp"** sale solo si el dueño carga el número del gremio (`PUBLIC_WHATSAPP_AYUDA`). | No mostrar un botón que no lleva a nadie. |
| D-021 | **`/sumate` ofrece el formulario recién cuando está el captcha** (`PUBLIC_TURNSTILE_SITE_KEY`). Mientras tanto sigue el botón de siempre; `/sumate/cargar` existe con `noindex` para probarlo. | Prender el alta es cargar una clave, sin tocar código. |
| D-022 | **El captcha no se ve** salvo que Cloudflare dude: ahí aparece un cuadrito arriba de "Enviar para revisión". Se carga recién al tocar Enviar. | Gratis y sin acertijos para gente grande; la página no carga nada de Cloudflare mientras se llena. |

## 2026-12-17 · Panel `/admin` (fase 1C): propuestas al dueño

Plan: `docs/superpowers/plans/2026-12-17-fase-1c-panel.md`. Las tomó Claude al armar el panel; **esperan que el dueño las confirme o las cambie**.

| # | Propuesta | Por qué |
|---|---|---|
| D-023 | **Rechazar usa los motivos de corrección más los propios** (no es una pyme, datos falsos, repetida). El motivo y la nota quedan en la historia de la ficha, nunca en el sitio. | Una sola lista que aprender; el rechazo casi siempre es por lo mismo que una corrección que no se hizo. |
| D-024 | **Desde el panel se editan solo textos y listas cortas**: nombre, frase, descripción, productos, lo más pedido, qué busca, cómo pedir, certificaciones, ciudad, barrio, pedido mínimo, entrega, catálogo, web y email público. Logo, fotos, rubro y teléfono los cambia la pyme con el formulario. | Arreglar una falta de ortografía no tiene que esperar a la pyme; cambiar la cara o el contacto de un negocio, sí. |
| D-025 | **El aviso a la pyme por WhatsApp lo mandás vos** con el botón "Escribirle": abre WhatsApp con el mensaje ya escrito (corrección con su motivo, o el link a la ficha aprobada). El sitio no manda WhatsApp solo. | Gratis y sin cuenta de WhatsApp Business; el email automático llega en la fase 1D. |
| D-026 | **Si la publicación automática falla, la ficha queda "Pendiente de publicar"** con un aviso arriba del panel y el botón Reintentar. Se publican hasta 90 por vez. | Que una caída de Cloudflare no deje una aprobación perdida sin que te enteres. |
| D-027 | **`/admin` no sale en el sitemap y robots.txt lo cierra**, además de Access. La página no trae ninguna ficha: todo llega después de entrar. | Que no aparezca en Google y que, aunque alguien vea el HTML, no haya nada. |

## 2026-12-17 · Avisos y pruebas (fase 1D): propuestas al dueño

Plan: `docs/superpowers/plans/2026-12-17-fase-1d-avisos-e2e.md`. Las tomó Claude; **esperan que el dueño las confirme o las cambie**.

| # | Propuesta | Por qué |
|---|---|---|
| D-028 | **Rechazar no manda email.** Si querés avisarle, usás **Escribirle**. | Un rechazo automático por email se siente frío; mejor que lo cuente una persona. Si lo querés, es una plantilla más. |
| D-029 | **El email de aprobada lleva el link a la ficha y el cartel con QR** para imprimir. Las imágenes para Instagram se suman cuando tengan una dirección fija. | El nombre de esas imágenes cambia en cada build y el email no lo conoce. |
| D-030 | **El panel solo acepta pedidos que salen de él mismo** (JSON y mismo origen), además de Access. | Que otra página abierta en tu navegador no pueda aprobar o rechazar fichas en tu nombre. |
| D-032 | **El email de "la recibimos" no repite lo que cargó la persona** (solo el nombre del negocio), y en ningún email lo que escribió se vuelve un link. | Ese email sale a cualquier dirección que pongan en el formulario: así nadie lo puede usar para mandar propaganda o estafas desde elegipyme.org. |
| D-031 | **Las pruebas del panel no pasan por Access**: reemplazan las respuestas del API dentro del navegador de prueba. El código del sitio no tiene ningún atajo para las pruebas. | Un atajo de acceso, aunque sea para pruebas, es una puerta que puede quedar abierta. El control de Access ya tiene sus propias pruebas. |

## 2026-12-17 · Kit al aprobar (EP-036): propuesta al dueño

Plan: `docs/superpowers/plans/2026-12-17-ep-036-kit-al-aprobar.md`. La tomó Claude; **espera que el dueño la confirme o la cambie**.

| # | Propuesta | Por qué |
|---|---|---|
| D-033 | **Cada ficha tiene dos imágenes para compartir en direcciones fijas**: `/<slug>/instagram.png` (1080×1080) y `/<slug>/estado.png` (1080×1920, para el estado de WhatsApp), con el color y la trama del rubro, el nombre, el QR y el link corto. Se generan siempre en el build; el email de aprobada y la página del cartel las enlazan. Completa lo que dejó pendiente D-029. | Con una dirección fija el email las puede nombrar sin conocer el build, y la persona las baja desde el celular sin pedir nada. |

## 2026-12-17 · Cruce pyme a pyme (EP-060): propuesta al dueño

Plan: `docs/superpowers/plans/2026-12-17-ep-060-cruce-pyme-a-pyme.md`. La tomó Claude; **espera que el dueño la confirme o la cambie**.

| # | Propuesta | Por qué |
|---|---|---|
| D-034 | **En "Lo que busca" de cada ficha aparecen hasta 3 pymes que lo venden**, con link a su ficha. Se buscan con el buscador del sitio y solo cuentan las que tienen todas las palabras; si no hay ninguna, no se muestra nada. Nunca la misma pyme, y las fichas de muestra no se mezclan con las reales. | Una sugerencia equivocada hace quedar mal a las dos pymes; mejor mostrar menos y que lo que aparece venga al caso. |

## 2026-12-17 · Lo que compran las pymes (EP-061): propuesta al dueño

Plan: `docs/superpowers/plans/2026-12-17-ep-061-lo-que-compran.md`. La tomó Claude; **espera que el dueño la confirme o la cambie**.

| # | Propuesta | Por qué |
|---|---|---|
| D-035 | **Una sola página, `/compran`, con lo que buscan comprar todas las pymes**, en vez de una página por producto. Aparece (y entra en el pie y el sitemap) recién cuando alguna pyme lo cargó. Una página por producto se suma cuando haya varias pymes buscando lo mismo. | Con pocas fichas, una página por producto serían cientos de páginas casi vacías, que además Google castiga. |

## 2026-12-17 · Filtros del buscador (EP-062): propuesta al dueño

Plan: `docs/superpowers/plans/2026-12-17-ep-062-filtros.md`. La tomó Claude; **espera que el dueño la confirme o la cambie**.

| # | Propuesta | Por qué |
|---|---|---|
| D-036 | **El filtro "Ciudad" de /buscar pasa a ser "Llega a"**: cuenta las pymes que llegan a esa ciudad según su cobertura (si no la cargaron, solo su propia ciudad). Se suman tres chips: "Vende a empresas" (vende a empresas), "Emite factura" y "Vende por mayor" (vende a mayoristas o revendedores). Cada chip aparece solo si alguna pyme del resultado tiene ese dato, y se combinan: la pyme tiene que cumplir todos. | Quien compra para su empresa pregunta primero si le llega, si factura y si vende por cantidad. Un chip sin pymes detrás sería relleno. |

## 2026-12-17 · Mapa y analítica (EP-063, EP-064): propuestas al dueño

Plan de EP-064: `docs/superpowers/plans/2026-12-17-ep-064-analitica-termino.md`. Las tomó Claude; **esperan que el dueño las confirme o las cambie**.

| # | Propuesta | Por qué |
|---|---|---|
| D-037 | **EP-063 (mapa) queda en pausa** hasta que las fichas tengan su punto en el mapa o haya pymes en más ciudades. Mientras, la página /ciudad hace de mapa. | Las fichas no tienen coordenadas (el formulario no las pide, D-019) y 13 de las 14 ciudades con pymes están en Gran Asunción: en un celular los puntos se pisan. Un mapa con tiles de afuera suma un servicio de terceros y JS, y eso lo decide el dueño. |
| D-038 | **Desde el buscador, los clics a WhatsApp y a "Ver ficha" mandan el slug y lo buscado** (cortado a 100 caracteres), nada más. Fuera del buscador, los clics siguen mandando solo el slug. | Así se sabe qué servicio buscaban cuando escribieron a cada pyme, dentro de la regla de analítica sin datos personales. |
| D-039 | **Contador y /prensa salen solo del build** (pymes, socias, ciudades y rubros, sin las de muestra) y /prensa afirma solo lo de `docs/claims.md`. El contacto para medios y las capturas quedan afuera hasta que el dueño los pase. La volanta del inicio deja de decir "socias" para todas cuando haya pymes que no lo son. | Para la prensa, un número inventado o redondeado hacia arriba es lo peor que puede pasar. Un contacto sin confirmar tampoco va. |
| D-040 | **En una ola de altas se publica en tandas.** Si hubo una publicación hace menos de 10 minutos, aprobar no vuelve a armar el sitio: la ficha queda "sin publicar" y el botón **Publicar ahora** (antes "Reintentar") publica todas juntas. Cada publicación queda en el historial de la ficha. Procedimiento en `docs/abrir-el-alta.md`. | Cada aprobación armaba el sitio entero. Con 100 altas en un día eran 100 builds en fila, y el plan gratis de Pages tiene 500 por mes. Si sale mal, una ficha aprobada tarda en salir hasta que se toca el botón: el panel lo avisa. |
| D-041 | **Los stickers son por ficha, con el QR de la ficha**: hoja A4 de cuatro, de 9 cm, para imprimir en papel adhesivo. No hay un sticker genérico "Elegí Pyme" sin QR, y el sello de socia sale en el cartel solo si la pyme es socia. | Un sticker que lleva directo a la pyme cumple la promesa de "directo a la pyme". Con el alta abierta, un cartel con sello para quien no es socia sería afirmar algo falso. |

| D-042 | **Logo nuevo: un toldo de negocio a rayas sobre una pared de ladrillos** (elegido por el dueño el 17/12/2026, opción D). *Reemplazada por D-058: el logo pasa a la ronda de 4 toldos.* El rojo de marca va solo en dos paños del toldo; el resto toma el color del texto, así sirve sobre claro, sobre oscuro y en una sola tinta. Reemplaza al cuadrado rojo con el tilde. El favicon cambia a blanco en pestañas oscuras. | El tilde se leía como "verificado", que es una palabra prohibida. El toldo dice "acá hay un negocio abierto" y los ladrillos, que se levantó de a poco. Se probó de 16 px a cartel. |
| D-043 | **Diseño colorido y alegre, sin reglas automáticas de diseño** (18/12/2026). El sitio pasa a color vivo, radios grandes, sombras, degradés, movimiento suave y emojis siempre con texto al lado, con Bricolage Grotesque en titulares y Manrope en texto. Se sacaron `check-tokens` y `check-contrast` y las reglas de colores por tokens, 12 px mínimo y contraste AA. Reemplaza lo visual del rebrand (`REBRAND.md`); el ángulo y los CTAs siguen. El color de acción: reemplazado por D-055. Cambiada por D-056 en sombras (plano, solo los logos montados llevan sombra) y radios (botones y chips en píldora); los emojis, reemplazados por D-057. | El sitio parecía del 2015 y la ficha, triste; el dueño quiere moderno. |

## 2026-12-19 · Qué es Elegí Pyme: propuestas al dueño

Spec: `docs/superpowers/specs/2026-12-19-rediseno-parte-4-que-es-design.md`. Las tomó Claude; **esperan que el dueño las confirme o las cambie**.

| # | Propuesta | Por qué |
|---|---|---|
| D-044 | **`/que-es` es la página que explica el sitio** (para personas e IA), con preguntas y respuestas, JSON-LD `AboutPage` + `FAQPage` + `Dataset` y link desde el pie, el inicio, `/prensa` y `llms.txt`. `/prensa` queda para números y kit; los hechos se escriben una sola vez, en `src/data/que-es.ts`. | La gente llega desde Google e IA (respuesta 15): necesitan una página que diga qué es, qué es gratis, de dónde salen los datos y cómo citarlos, sin duplicar `/prensa`. |
| D-045 | **"Quién lo hace" no se publica hasta que el dueño confirme la frase** (por ejemplo, "Elegí Pyme es un proyecto de Asomipymes") y se sume a `docs/claims.md`. Hasta entonces la página dice solo que cada ficha marca si la pyme es socia de Asomipymes. | Es lo primero que cita una IA y hoy no está en claims; con el alta abierta a cualquier pyme (D-015) no se puede deducir. |

## 2026-12-19 · Listados: propuestas al dueño

Spec: `docs/superpowers/specs/2026-12-19-rediseno-parte-6-listados-design.md`. Las tomó Claude; **esperan que el dueño las confirme o las cambie**.

| # | Propuesta | Por qué |
|---|---|---|
| D-046 | **En `/ciudad/<ciudad>` los rubros pasan arriba, como píldoras, y se saca la grilla de rubros del final.** En `/rubro/<rubro>` se suma la fila "Por ciudad". | Quien entra a una ciudad quiere filtrar enseguida, desde el celular, sin bajar toda la lista. Las píldoras llevan a las mismas páginas que las baldosas. |
| D-047 | **Cada tarjeta de pyme lleva el color de su rubro** (franja arriba, fondo del logo y punto), en todos los listados, la búsqueda, el inicio y "Otras pymes del rubro". | El color del rubro ya es la identidad de la ficha y de la portada; en las listas ayuda a ver de un vistazo qué es cada pyme. |

## 2026-12-19 · Alta y panel: propuestas al dueño

Spec: `docs/superpowers/specs/2026-12-19-rediseno-parte-8-alta-panel-design.md`. La tomó Claude; **espera que el dueño la confirme o la cambie**.

| # | Propuesta | Por qué |
|---|---|---|
| D-048 | **El panel (`/admin`) usa los componentes nuevos (botones, campos, chips, tarjetas y titulares) pero sin emojis, degradés ni movimiento de más.** El alta sí lleva el tono alegre: emojis con texto, barra de avance de color y festejo al enviar. Cambiada por D-057: tampoco el alta lleva emojis, solo íconos de línea. | El panel lo usa una sola persona para revisar rápido, y el color de fiesta ahí distrae. El alta es la primera impresión de la pyme. |

## 2026-12-19 · Factura: propuesta al dueño

Spec: `docs/superpowers/specs/2026-12-19-rediseno-parte-5-factura-design.md`. La tomó Claude a partir del pedido del dueño del 18/12; **espera que el dueño la confirme o la cambie**.

| # | Propuesta | Por qué |
|---|---|---|
| D-049 | **Factura por defecto.** En el alta "Sí, doy factura" viene marcado; quien elige "No" tiene que contar por qué, y ese motivo es privado (tabla `privados`, solo lo ve el panel). Las fichas viejas sin el dato no se tocan: no se muestran como que facturan. El inicio y `/prensa` dicen "Casi todas dan factura: N de M" solo si hay al menos 10 pymes y al menos el 80 % de **todas** (con o sin dato) factura; si no, no se dice nada. | Lo pidió el dueño el 18/12. El motivo puede tocar la situación fiscal de la pyme, y un número que cuenta en contra las fichas sin dato no se puede inflar. |

## 2026-12-19 · Blog: propuesta al dueño

Spec: `docs/superpowers/specs/2026-12-19-rediseno-parte-7-blog-design.md`. La tomó Claude en la parte 7 del rediseño; **espera que el dueño la confirme o la cambie**. La primera nota (`como-encontrar-una-pyme`) queda en borrador hasta que el dueño la lea y le saque el `borrador`.

| # | Propuesta | Por qué |
|---|---|---|
| D-050 | **El blog son notas en Markdown dentro del repo** (`src/content/blog/`), con frontmatter `titulo`, `bajada`, `fecha`, `imagen` y `imagenAlt` opcionales y `borrador`. `/blog`, el link del pie, el sitemap y `llms.txt` muestran el blog solo cuando hay al menos una nota publicada; los borradores se ven fuera de producción con `noindex` y nunca salen en producción (ni la página ni su imagen). `blog` queda reservado como slug. La primera nota queda en borrador hasta que el dueño la apruebe. | Sin notas aprobadas, un `/blog` vacío sería relleno. Markdown en el repo no necesita panel ni base: cada nota pasa por git y la revisión de siempre, igual que los claims. |

## 2026-12-19 · Modo oscuro: propuesta al dueño

Spec: `docs/superpowers/specs/2026-12-19-rediseno-parte-9-modo-oscuro-design.md`. La tomó Claude en la parte 9 del rediseño; **espera que el dueño la confirme o la cambie**. Lo marcado "(a confirmar por el dueño)" lo decidí sin él.

| # | Propuesta | Por qué |
|---|---|---|
| D-051 | **Modo oscuro automático, sin interruptor** (19/12/2026). *La parte de seguir al sistema, sin interruptor: Reemplazada por D-052. Los colores oscuros siguen vigentes.* Sigue a `prefers-color-scheme` con los valores de `docs/direccion-visual.md` y los que completa la parte 9 (gris `#262240`, beige `#2A2416`, meta `#A9A4C8`, borde de controles `#77729A`, banda `#2A2257`; a confirmar por el dueño). Los botones violeta y los colores de rubro con texto blanco no cambian; el violeta como texto pasa a `#A48BFF` (a confirmar por el dueño); el claro del rubro se reemplaza por una mezcla del rubro al 30 % con la superficie (a confirmar por el dueño); el logo del socio sigue sobre su claro; el sello queda sobre blanco. Las bandas oscuras (hero, llamados, pie) se ven violeta profundo, no negras (a confirmar por el dueño). Portadas, QR y kit no cambian. Un test calcula el contraste de los tokens en los dos modos y un e2e recorre las pantallas clave en oscuro y en claro. Dos cambios chicos que tocan el claro: la volanta "Lo que busca" (`PymeAPyme.astro`, caja blanca dentro de la banda) pasó a la volanta común porque tenía 1,55:1 de contraste, y el borde de los campos pasó de `#8C87A8` a `#8883A3` (de 2,87 a 3,03:1 sobre `gris`). En oscuro, la franja de color de la tarjeta tapa los 6 px de arriba del borde de 1 px. | Lo pidió el dueño en el checkpoint 0. Sin JS ni interruptor no hay nada que guardar ni que cargar, y el sitio respeta lo que la persona eligió en el celular. |

## 2026-12-19 · Modo oscuro a elección

Lo pidió el dueño en el chat el 19/12/2026: "No me gusta el modo oscuro. Ponele modo claro default y que la gente con un toggle elija si quiere oscuro". El botón va abajo, en el pie. Plan: `docs/superpowers/plans/2026-12-19-modo-oscuro-a-eleccion.md`.

| # | Decisión | Por qué |
|---|---|---|
| D-052 | **El modo oscuro es a elección (botón en el pie); el sitio arranca en claro** (19/12/2026). Siempre arranca en claro, aunque el celular esté en oscuro. El botón "🌙 Usar modo oscuro" de la franja de abajo del pie prende el oscuro y pasa a decir "☀️ Usar modo claro" (el texto dice la acción; sin `aria-pressed`). Al imprimir (cartel, stickers) va siempre en claro. La elección queda en `localStorage.tema` del navegador y no va a la analítica. Sin JS no hay botón y el sitio queda en claro. Los colores oscuros son los de D-051; solo cambia cuándo se aplican: cuelgan de `data-tema="oscuro"` en `<html>`. Reemplaza la parte de D-051 que seguía a `prefers-color-scheme`. | Al dueño no le gusta el oscuro como arranque; así cada persona lo elige. |

## 2026-12-19 · El alta sin cédula ni RUC

Lo decidió el dueño en el chat el 19/12/2026: "Nadie va a querer meter su CI ahí, podés quitar esa opción".

| # | Decisión | Por qué |
|---|---|---|
| D-053 | **El alta ya no pide el RUC ni la cédula** (19/12/2026). El campo sale del formulario (`/sumate/cargar`) y de "Tené a mano"; no queda ni como opcional. Las solicitudes guardadas antes que lo traen lo siguen mostrando en el panel, y el cruce con el padrón y la búsqueda de duplicados por RUC quedan para esas. Reemplaza a D-008. La marca "Verificada" de D-011 ya no puede apoyarse en el RUC o la cédula del formulario: **cómo se verifica una pyme queda a definir por el dueño**. | La gente no los quiere dar y frena el alta. |
| D-054 | **Cualquiera puede cargar una pyme; el dueño pide un cambio o la baja** (19/12/2026), como en Google Maps. El alta pregunta "¿Es tu negocio?" (Sí / No, la conozco), obligatoria; la respuesta va con los datos privados como `esDueno` y solo la ve el panel. Con "No" no se pide el cargo. Cada ficha tiene el link "¿Es tu negocio?" a `/pedir-cambio`, donde el dueño pide un cambio o la baja con su contacto; el pedido va a la tabla `pedidos` de D1 (migración 0004) y el panel lo muestra en "Pedidos de cambio o baja", con "Abrir ficha" y "Marcar atendido". La baja se hace con Rechazar, que ya existía. El contacto del pedido es privado (`campos-privados.json`). | Lo pidió el dueño: más pymes cargadas sin esperar a que cada dueño lo haga, y el dueño siempre puede corregir o sacar su ficha. |
| D-055 | **Terracota en lugar del violeta, e inicio más liviano** (19/12/2026). El color de acción pasa a terracota (`accion` #AD4325, hover #8F361D, claro #FBECE5; en oscuro el texto de acción #F29A7E) y el hero del inicio usa el degradé `hero-desde` #5A2414 → `hero-hasta` #1E1512. `marca`, `sello` y los colores de rubro no cambian. El inicio queda en la versión B: buscador, los 3 pasos en una línea y "Probá con" en el hero; 2 pymes al azar; una fila de 6 rubros (los que tienen más pymes) con el link a los 18; los llamados de pedido y de sumarse. Se fueron las píldoras de rubro, el contador y "Así de directo". Cambia D-043 solo en el color de acción. Cambiada por D-056: el hero pasa a terracota plana (sin degradé) y al inicio se le suman cintas. | Al dueño no le gusta el lila y el inicio estaba muy cargado; eligió la versión B y la terracota en la maqueta. |
| D-056 | **Estilo A, inspirado en Too Good To Go** (20/12/2026). En cada bloque manda un solo color, que lo ocupa de lado a lado. Los titulares van angostos y en mayúscula, y hay una frase grande de peso normal (`.frase`). Se suman cintas que se mueven (quietas con movimiento reducido), botones píldora planos que repiten dos CTA, y logos que se montan sobre el borde del bloque. Cambia D-043 en las sombras (el sitio es plano; solo llevan sombra los logos montados) y en los radios (botones y chips en píldora; las tarjetas siguen entre 8 y 28 px). Reemplaza el degradé del hero de D-055 por terracota plana; la estructura del inicio de D-055 sigue, con las cintas. La ficha pasa a dos columnas en la computadora, con el contacto fijo a la derecha. | El dueño rechazó la propuesta "sobria y cálida" y eligió la A en la maqueta: el colorido se mantiene, más ordenado. |
| D-057 | **Sin emojis** (20/12/2026). El sitio no usa emojis en ningún lado, solo los íconos de línea de `src/components/iconos.ts`, siempre con texto al lado. Reemplaza "emojis con texto al lado" de D-043 y "emojis con texto" de D-048. | El dueño pidió íconos de línea en vez de emojis de celular. |

## 2026-12-19 · Entre Pymes

Lo eligió el dueño en el chat el 19/12/2026 (nombre y logo de la ronda). Plan: `docs/superpowers/plans/2026-12-19-entre-pymes.md`; el plan la numeraba D-056, pero ese número lo tomó el estilo A. Se implementó la noche del 20/12/2026, en `dev`.

| # | Decisión | Por qué |
|---|---|---|
| D-058 | **El nombre pasa a Entre Pymes** (19/12/2026), la comunidad de pymes que se ayudan entre ellas. El dominio es entrepymes.com.py (entrepymes.org y .com ya estaban tomados); el sitio lo usa por defecto, pero **el dueño tiene que registrarlo y conectarlo** (EP-111). El logo es una ronda de 4 toldos en el rojo y el azul de la bandera (`logo-rojo` #D52B1E, `logo-azul` #0038A8; en oscuro y sobre las bandas de tinta, #F0473A y #5B8DEF), con "Entre **Pymes**" en Bricolage 800, "Pymes" en azul. Reemplaza al toldo con ladrillos de D-042. El rojo `marca` queda solo para el sello. Favicon SVG que cambia con el tema del sistema, ícono de Apple y manifiesto, generados con `scripts/iconos.mjs`. Lo interno no cambia de nombre: el proyecto de Pages (`elegipyme-web.pages.dev` sigue andando para los QR impresos), D1, R2, el repo, `wrangler.toml`, la clave `elegipyme:borrador` y los slugs. | El dueño quiere un nombre que hable de comunidad, no de elegir. El logo sale de su idea de toldos en ronda, que se vea bien de 16 px a cartel, en oscuro y en una sola tinta (variante A y paleta "Paraguay" del lienzo). |

## 2026-12-20 · Lo que quedó del estilo A y Entre Pymes

El dueño delegó estas decisiones en el chat ("Tomá vos las decisiones", 20/12/2026). Las tomó Claude; el dueño puede cambiarlas.

| # | Decisión | Por qué |
|---|---|---|
| D-059 | **Se publican las 11 notas del blog** (se les sacó `borrador: true`). **"Pymes" queda en azul** en el logo, como dice el plan de D-058. De la revisión del estilo A: los logos del hero cargan en diferido para que no se bajen en el celular, donde no se ven (M3); la tarjeta de una pyme sin ciudad dice "Envía a Asunción y Central", "Envía a {ciudad}" o "Envía a N ciudades" (M4); el logo de la tarjeta ya mide 68 px con el borde (M5, sin cambio); la crema queda en modo oscuro en la píldora de la cabecera, la volanta del hero y `boton-crema`, porque con tinta da buen contraste (M6, excepción anotada en `docs/direccion-visual.md`); se saca la portada de tipo "ficha", que ya no se usaba (M7); el índice del buscador (96 kB, 17 kB comprimido) y el inicio (121 kB, 24 kB comprimido) con 200 fichas quedan así y se vuelven a medir con 500 (M8). | Son las que el reporte del 20/12 dejaba esperando. Las notas ayudan a que el sitio aparezca en más búsquedas, y no tienen palabras prohibidas ni datos fuera de `docs/claims.md`. Lo demás es lo más simple que cumple la spec. |

## 2026-12-21 · Que te ayude tu IA a completar

| # | Decisión | Por qué |
|---|---|---|
| D-060 | **El formulario suma "Que te ayude tu IA a completar"**, plegado debajo de "Empezar": la pyme copia un pedido, lo pega en su IA, y pega o sube lo que le devolvió. Se cargan solo los campos públicos que pasan el esquema; lo privado, el logo y las fotos se cargan a mano. Van **los logos** de Gemini, Claude y Meta AI en un solo color (simple-icons, CC0); ChatGPT va con el nombre solo, porque OpenAI no deja usar el suyo ahí. | El dueño lo pidió ("me da pereza completar el formulario") y pidió los logos (21/12/2026). Es opcional: quien no usa IA sigue como siempre. |
