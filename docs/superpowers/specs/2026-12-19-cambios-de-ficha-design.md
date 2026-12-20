# Cambios de ficha con el formulario del alta: diseño

Fecha: 19/12/2026. Aprobado en la conversación por el dueño. Decisión D-057, ticket EP-111. Los números D-056, EP-109 y EP-110 los usa el plan de Entre Pymes.

## Qué queremos

Hoy `/pedir-cambio?ficha=<slug>` es un mensaje libre. El dueño de una pyme no ve qué figura en su ficha ni puede corregirlo de forma ordenada. El dueño del sitio, a su vez, tiene que pasar a mano cada cambio.

La página nueva funciona así:
- El dueño de la pyme abre `/pedir-cambio?ficha=<slug>` y ve **el mismo formulario de "Publicá tu pyme"**, con los datos públicos actuales ya cargados.
- Cambia lo que quiere y lo manda.
- En `/admin`, el dueño del sitio ve **solo los campos que cambiaron**, con el antes y el después, y **acepta o rechaza cada campo**.

Respuestas del dueño (19/12/2026):
- **Seguridad:** cualquiera puede mandar un cambio y el dueño del sitio lo verifica. Los cambios de contacto (WhatsApp, teléfono, email) salen marcados, con un botón para escribir al número viejo.
- **Alcance:** se puede cambiar todo, como en el alta: nombre, rubro, descripción, contacto, horario, productos, redes, fotos y logo.
- **Baja:** se pide con un link chico aparte, "¿Querés que saquemos tu ficha?", que lleva al pedido simple de hoy.

No es EP-100 ("Edición propia por link al email"). Acá no hay edición directa: todo pasa por el panel.

## Reglas que no se tocan

- **Datos privados** (`campos-privados.json`: email, RUC, razón social, etc.): nunca se cargan en el formulario ni salen en `dist/`. En la edición van en blanco, con el texto "Si no cambió, dejalo vacío". Vacío quiere decir "sin cambio", no "borrar".
- **Slug:** no cambia aunque cambien el nombre o el rubro, así que los QR impresos siguen andando.
- **Fichas:** solo se aceptan pedidos para fichas aprobadas (`esFichaAprobada`), y nunca para las de muestra.
- **Pedidos cerrados:** sin Turnstile ni WhatsApp de ayuda, la página se comporta como hoy (`pedidosAbiertos`).
- **Migraciones:** son manuales. La 0005 la aplica el dueño.
- **Analítica:** sin datos nuevos.

## Partes

### 1. Datos públicos por ficha (build)

- Una ruta estática nueva, `src/pages/[slug]/datos.json.ts`, devuelve la `Ficha` pública de cada socio aprobado, sin las de muestra y sin el campo `muestra`.
- `validate:build` ya frena si una clave privada aparece en `dist/`, y ese control cubre estos archivos.
- Una prueba nueva confirma que `/<slug>/datos.json` existe y que no tiene ninguna clave de `CAMPOS_PRIVADOS`.

### 2. Formulario en modo cambio

- `/pedir-cambio` arma el formulario de `sumate/cargar` con los mismos pasos (`PASOS`) y las mismas islas de `src/islands/formulario/`, más un modo `cambio`.
- La lógica que comparten pasa a un componente común. No se duplica el formulario de 770 líneas.
- En modo cambio:
  - Al cargar, lee `/<slug>/datos.json` y llena los campos con una función pura `solicitudDesdeFicha(ficha)` (en `src/lib/cambios/`).
  - Si la ficha no existe o no se puede leer, muestra el pedido simple de hoy, con un aviso.
  - El título dice "Cambiá los datos de <nombre>".
  - El paso "¿Es tu negocio?" no aparece: se da por hecho.
  - Las fotos y el logo actuales se ven como ya cargados. Se pueden sacar o reemplazar, y lo nuevo sube a R2 como en el alta.
  - El borrador se guarda en otra clave, `elegipyme:cambio:<slug>`, para no pisar un alta a medias.
  - Al final pide el contacto de quien pide (obligatorio y privado, como en `pedidos`) y pasa Turnstile.
  - Si no se cambió nada, no deja mandar: "No cambiaste ningún dato".
- Abajo del formulario va el link "¿Querés que saquemos tu ficha?", al pedido simple con el motivo `baja` ya elegido.

### 3. Recepción y tabla

- `migrations/0005_cambios.sql` crea la tabla `cambios`:
  - `id`;
  - `slug`;
  - `propuesta`: JSON con la `Ficha` completa que mandó;
  - `privados`: JSON con los datos privados nuevos, o nulo. No lo lee el build;
  - `contacto`: privado;
  - `estado`: `nuevo`, `aplicado` o `rechazado`;
  - `decisiones`: JSON con campo → `aceptado` o `rechazado`;
  - `ip_hash`, `creado` y `resuelto`.
- `POST /api/cambios` sigue el modelo de `recibirPedido` y `recibirSolicitud`: tamaño máximo, Turnstile, ficha aprobada, validación con `solicitudSchema` y la sal de IP.
- Si la misma ficha tiene varios pedidos `nuevo`, ninguno pisa al otro: así un tercero no puede borrar el pedido del dueño. En el panel salen juntos, el más nuevo primero, y cada uno se resuelve aparte.
- La comparación se hace contra la ficha **como está al abrir el pedido en el panel**, no como estaba al mandarlo. Si otro cambio ya se aplicó, solo se ve lo que todavía difiere.
- Se avisa al dueño del sitio por el mismo canal que el alta.
- La tabla `pedidos` sigue igual y queda para bajas y otros pedidos.

### 4. Panel

- `/admin` suma la sección "Cambios pedidos", con la cantidad de pedidos `nuevo`.
- Al abrir uno, una función pura `compararFichas(actual, propuesta)` lista los campos que cambiaron, cada uno con su etiqueta, el antes y el después.
  - Las listas (fotos, productos, redes, horarios) se comparan como un solo campo cada una.
  - Los datos privados nuevos se muestran solo en el panel.
- Cada campo tiene "Aceptar" o "Rechazar". Arriba van los atajos "Aceptar todo" y "Rechazar todo".
- WhatsApp, teléfono y email salen **marcados en rojo**, con el botón "Escribir al número viejo", que abre `wa.me` con el número que figura hoy.
- "Aplicar" (`POST /api/admin/cambios/<id>`):
  - mezcla en `fichas.datos` solo los campos aceptados, con `aplicarCambios(actual, propuesta, decisiones)`, una función pura;
  - pasa los privados aceptados a `privados`;
  - marca `publicar_pendiente = 1` y guarda las decisiones;
  - cierra el pedido como `aplicado`, o `rechazado` si no se aceptó nada.
  - Todo va en una sola transacción (`batch`).
- Publicar sigue siendo el mismo botón de hoy.

## Pruebas

Unitarias:
- `solicitudDesdeFicha`: devuelve una ficha completa y una mínima, sin claves privadas.
- `compararFichas`:
  - sin cambios da una lista vacía;
  - un cambio de texto, uno de lista y uno de contacto aparecen marcados;
  - una foto sacada cuenta como cambio.
- `aplicarCambios`:
  - con una aceptación parcial, solo cambian los campos aceptados;
  - el slug nunca cambia.
- La recepción:
  - rechaza una ficha no aprobada, un pedido sin contacto, uno sin cambios, uno sin Turnstile o uno demasiado grande;
  - un segundo pedido para la misma ficha no borra el primero.

Build:
- `/<slug>/datos.json` existe y no tiene claves privadas.

e2e:
- abrir `/pedir-cambio?ficha=<slug de ejemplo>` y ver los campos llenos;
- cambiar la descripción y ver el resumen;
- el link de baja lleva al pedido simple.

## Fuera de alcance

- Que el dueño de la pyme edite directo, sin pasar por el panel (EP-100).
- Un historial de versiones de la ficha.
- Avisarle a quien pidió el cambio cuando se aplica: queda en manos del dueño del sitio, por WhatsApp.
