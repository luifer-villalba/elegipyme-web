# Alta de pymes y ficha nueva: diseño

Fecha: 2026-12-16 · Rama: `alta-de-pymes` · Estado: aprobado en conversación, falta revisión del spec escrito.
Decisiones del dueño que lo respaldan: `docs/decisiones.md` (D-001 a D-013).
Ideas de origen (Fable): ficha ideal, formulario y top 5 de la maqueta, volcadas acá.

## 1. Para qué

Elegí Pyme pasa de ser el directorio de los socios de Asomipymes armado desde un CSV a ser **la red donde las pymes paraguayas se encuentran entre sí**: proveedor, cliente y aliado a un WhatsApp de distancia. Primero pyme a pyme, después el público en general (D-002).

Se quiere que crezca mucho y llegue a la prensa. Por eso:

- La ficha se diseña desde lo que necesita quien compra, no desde las columnas que había.
- Cualquier pyme se carga sola por un formulario público. Nada se publica sin la aprobación del dueño.
- Se arranca de cero: no se migra el CSV (D-004). Antes del lanzamiento público hay una siembra silenciosa hasta ~200 fichas aprobadas (D-013).

### Criterios de éxito

1. Una persona de 70 años con computadora completa el alta sola, sin llamar a nadie, en menos de 15 minutos.
2. El dueño aprueba una ficha desde el celular en menos de 1 minuto cuando los chequeos dan bien.
3. Una ficha aprobada está publicada en menos de 5 minutos.
4. Ningún dato privado aparece en `dist/`, en el índice del buscador ni en la analítica.
5. Ninguna ficha publicada muestra relleno ("—", "Sin datos", texto inventado).
6. El sitio aguanta un pico de lanzamiento sin cambiar de plan (todo estático + Functions en plan gratis).

### Fuera de alcance (por ahora)

- Edición propia de la ficha por la pyme (D-005). Las correcciones las carga el dueño en el panel.
- WhatsApp por API de Meta. Los avisos de WhatsApp son links `wa.me` armados que el dueño manda con un toque.
- Varios aprobadores, roles, cuentas de usuario.
- IA que redacte descripciones (se evalúa después, siempre con antes/después visible).

## 2. Quién entra

- **Cualquier pyme paraguaya** (D-001).
- **"Socia de Asomipymes"**: marca que pone el dueño tras cruzar con el padrón. Solo dice que es socia.
- **"Verificada"**: marca aparte, para cualquier pyme, socia o no, cuyo RUC/cédula y existencia confirmó el dueño (D-011). Desde D-053 el alta no pide RUC ni cédula: cómo se verifica queda a definir por el dueño.
- Ninguna de las dos la puede encender la pyme.

## 3. La ficha

Regla de siempre: **campo vacío = bloque que no existe**. Las preguntas que la ficha contesta en 10 segundos: ¿hacen lo que necesito?, ¿me sirve a mí?, ¿me puedo fiar?, ¿cómo sigo?, y, por el ángulo pyme a pyme, ¿qué buscan, así les vendo?

Niveles: **O** obligatorio (sin esto no se envía) · **R** recomendado (suma al indicador) · **Op** opcional.

### A. Identidad

| Campo | Nivel | Notas |
|---|---|---|
| Nombre comercial | O | De acá sale el slug. |
| Logo cuadrado, mín. 400 px | O | Sin logo no se envía (D-003). Sin "logo con iniciales" (D-007). |
| Frase corta "qué hacés y para quién" | O | Máx. 90 caracteres. Es lo que se lee en la tarjeta. |
| Rubro principal + hasta 2 secundarios | O / Op | Lista de `src/data/rubros.ts`. |
| Foto de portada | R | Sin ella, portada generada con Satori como hoy. |
| Marcas "Socia de Asomipymes" / "Verificada" | dueño | Nunca las pone la pyme. |

### B. Qué ofrece

| Campo | Nivel | Notas |
|---|---|---|
| Productos o servicios, 3 a 12 etiquetas | O | Alimentan el buscador. Sugerencias por rubro. |
| Descripción, 80 a 600 caracteres | O | Guiada por "¿Qué hacés? ¿Para quién? ¿Qué te diferencia?". |
| Fotos de trabajos, 2 a 8 con pie | R | Recomendadas, no obligatorias (D-006). |
| Precios orientativos, hasta 5 filas "Qué / Desde Gs." | R | Siempre "desde". |
| Lo que más nos piden, 1 a 3 | Op | |
| Catálogo (link o PDF) | Op | |

### C. Pyme a pyme (bloque nuevo, el corazón del ángulo)

| Campo | Nivel | Notas |
|---|---|---|
| Le vendo a: consumidor final / empresas / mayoristas / revendedores / Estado | O (al menos uno) | Filtro "vende a empresas". |
| **Lo que busco**: hasta 5 cosas que necesita comprar | R | Habilita "Pymes que buscan lo que vendés" (fase 4). |
| Emito factura legal: sí / no | R | Si es "no", no se muestra nada. |
| Pedido mínimo / venta por mayor | Op | |
| Capacidad: "yo solo/a", "2 a 5", "6 a 20", "más de 20" | Op | Para pedidos grandes. |

### D. Cómo comprar

| Campo | Nivel | Notas |
|---|---|---|
| WhatsApp de ventas | O | Normalizado con `parsearTelefono()`. |
| Cómo atendés: local a la calle / con cita / solo envíos / a domicilio / online | O (casillas) | |
| Ciudad | O | Lista de ciudades de Paraguay. |
| Barrio | R | |
| Zona de cobertura: mi ciudad / lista de ciudades / todo Central / todo el país por encomienda | O | Habilita "Llega a tu ciudad". |
| Envío: no hago / delivery propio / encomienda / retiro | R | "No hago" cuenta como completo. |
| Horarios por día, con plantillas | R | Habilita "Abierto ahora". |
| Medios de pago (casillas) | R | |
| Cómo pedir (1 a 3 pasos o frase de lista) | R | |
| Tiempo de entrega habitual | Op | |

### E. Confianza

Año de inicio ("Desde 2011") R · quién está detrás (nombre de pila + foto, con consentimiento) Op · hasta 4 preguntas frecuentes con sugeridas por rubro Op · certificaciones o registros Op.

### F. Dónde

Dirección + punto en el mapa: R solo si "local a la calle"; botón "No quiero mostrar mi dirección". Referencia Op. Instagram, Facebook, TikTok, web, fijo, email público Op.

### Datos privados (nunca se publican)

Sección aparte con fondo distinto y título fijo: **"Esto no se publica. Es solo para confirmar que el negocio es tuyo."**

Nombre y apellido de quien carga (O) · cargo: dueño/a, socio/a, encargado/a, familiar que ayuda (O) · WhatsApp de contacto, con "es el mismo de ventas" (O) · email (R) · ~~RUC **o** cédula (O, D-008)~~ (ya no se pide, D-053) · razón social (Op) · ¿Sos socia de Asomipymes? sí / no / quiero serlo (O) · número o nombre de socia (Op) · cómo te enteraste (Op) · casilla "los datos son reales y tengo permiso para usar el logo y las fotos" (O) · casilla de consentimiento de publicación (O).

"Quiero serlo" genera un contacto para el gremio (se exporta desde el panel).

### Indicador de ficha completa

- Por bloques, no porcentaje: "Tu ficha tiene 5 de 7 partes" (Identidad, Qué ofrecés, Fotos, Pyme a pyme, Dónde y cuándo, Cómo comprar, Confianza).
- Niveles internos (solo pyme y panel): **Lista para publicar** (obligatorios) · **Completa** (+2 fotos, horarios, pagos, envío) · **Destacable** (+precios, preguntas, año, lo que busco).
- Lo que no aplica cuenta como completo. Nunca valores precargados. El nivel nunca se muestra al comprador.
- A igual relevancia en el buscador, primero la ficha más completa (D-009). El formulario lo dice: "Las fichas completas salen antes".
- Cada sugerencia dice qué gana, sin cifras inventadas: "Agregá tus horarios y la gente va a ver 'Abierto ahora'".

## 4. El formulario (`/sumate/cargar`)

### Principios (gente mayor con computadora)

- Una pantalla, un tema, una columna, máx. 5 campos a la vista.
- Campos y etiquetas de 18 px, botones de 56 px. Etiqueta siempre arriba, nunca solo placeholder. Ejemplo real debajo de cada campo.
- Botones que dicen lo que pasa: "Seguir con las fotos". "Volver" nunca borra.
- Elegir antes que escribir: rubro con botones e íconos, casillas grandes.
- Validación al salir del campo; el mensaje dice qué hacer ("Al número le falta un dígito. Tiene que ser como 0981 123 456"). Al tocar "Seguir" con faltantes, lleva al primero y lo nombra. Color nunca es la única señal.
- Correcciones automáticas con aviso: mayúsculas sostenidas → oración ("Lo pasamos a 'Panadería Don Luis'. ¿Está bien?"), espacios, `https://` que falta.
- Barra "Paso 3 de 6: Logo y fotos" y "Te lleva unos 10 minutos".
- Botón fijo "¿Te trabaste? Escribinos por WhatsApp", con el paso en el mensaje.
- Turnstile invisible, recién al enviar.
- **La ficha se arma al lado mientras se escribe** (en celular, botón "Ver mi ficha"), con el mismo componente de la ficha publicada.

### Pasos

0. Entrada: "Cargá tu pyme en 10 minutos. Es gratis." Qué tener a mano (logo, 2–3 fotos, WhatsApp; el RUC o la cédula ya no, D-053). Una ficha de ejemplo terminada. Link "¿No tenés logo? Te mostramos cómo hacer uno gratis".
1. **Tu negocio**: nombre, rubro, frase corta.
2. **Qué ofrecés**: productos/servicios, descripción, le vendo a, lo que busco, precios (plegado, opcional).
3. **Logo y fotos**: taller de logo + fotos de trabajos.
4. **Dónde y cuándo**: cómo atendés, ciudad, barrio, cobertura, envío, horarios (plantillas), mapa si hay local.
5. **Contacto y cobro**: WhatsApp ("Lo vamos a guardar como +595 981 123 456", botón "Probar mi número"), pagos, factura, cómo pedir, redes.
6. **Tus datos y revisión**: datos privados, vista previa real (celular y computadora) con "Cambiar" por bloque, hasta 3 sugerencias "Agregar ahora", y "Enviar para revisión".

Después de enviar: "Recibimos tu ficha. La revisamos y te avisamos por WhatsApp al 0981…", el link que va a tener y qué pasa después. **No se promete plazo** (D-010).

### Taller de logo

Zona grande "Tocá acá para elegir tu logo" (JPG, PNG, WebP, HEIC). Se achica en el navegador. Recorte cuadrado con botones + y − (no solo gestos). Botón "Poner fondo blanco". Chequeo de nitidez con opción de seguir si pasa el mínimo. Vista en tres tamaños reales: tarjeta, ficha, cartel con QR. Ejemplos de qué no vale (fotos de personas, de productos, capturas). Guía sin logo, tres caminos: Canva, texto para pedírselo a una IA ya escrito con su nombre y rubro, foto del cartel o tarjeta.

### Borrador

Se guarda solo en el navegador (texto en localStorage, imágenes en IndexedDB) con "Guardado 14:32". Al volver: "Tenés una ficha a medio cargar de X. Seguir donde quedé / Empezar de nuevo". "Seguir después" genera un link privado que vence a los 30 días (único caso en que el borrador va al servidor).

## 5. Panel del dueño (`/admin`)

- Protegido con **Cloudflare Access** (email del dueño). Sin usuarios propios.
- **Cola** con filtros: Recibida · Pedí corrección · Aprobada · Rechazada · Pendiente de publicar.
- **Chequeos automáticos** antes de mostrar: duplicado por WhatsApp, RUC o nombre parecido · celular válido · nitidez y tamaño del logo · cruce con el padrón de Asomipymes si dice ser socia (coincide / no coincide / revisar).
- **Pantalla de revisión**: ficha tal como quedaría a un lado, datos privados y chequeos al otro. Botones: **Aprobar** · **Aprobar con sello de socia** · casilla **Verificada** · **Pedir corrección** (motivo de lista + nota) · **Rechazar**. "Escribirle" abre WhatsApp con mensaje armado.
- **Editar cualquier ficha**, publicada o no, desde el día uno (D-005).
- Aprobar → `fichas.estado = publicada` → Deploy Hook. Si el hook falla: "Pendiente de publicar" con botón reintentar.
- Usable desde el celular a 360 px.

## 6. Avisos (Resend, email)

| Cuándo | A quién | Qué |
|---|---|---|
| Solicitud nueva | Dueño | Nombre, rubro, chequeos, link a la revisión |
| Recibida | Pyme | Copia de lo enviado y qué sigue (sin plazo) |
| Corrección | Pyme | Motivo; el email al dueño trae además el `wa.me` armado |
| Aprobada | Pyme | Link a la ficha, kit (cartel QR, imagen para Instagram y estado), lo que le falta |

## 7. Arquitectura

```
Formulario (isla) ─Turnstile─► Function POST /api/solicitudes ─► D1 + R2
                                         └─► Resend → dueño
/admin (Access) ─► Functions /api/admin/* ─► aprobar → D1 → Deploy Hook
Build Astro ─► lee de D1 solo fichas publicadas (campos públicos) ─► sitio estático
```

- **Cloudflare Pages + Functions + D1 + R2 + Turnstile + Access**, plan gratis. Resend para email (D-012).
- **D1**: `fichas` (públicos + estado + marcas + nivel), `privados` (1:1 con fichas, nunca la lee el build), `eventos` (auditoría: quién, qué, cuándo).
- **R2**: `logos/<id>.webp`, `fotos/<id>/<n>.webp`, servidas por dominio propio con caché.
- **Contrato único**: el esquema Zod de `src/lib/socio.ts` se reemplaza por `src/lib/ficha/` (esquema público + esquema privado + limpieza). Lo usan formulario, Functions, panel y build. `campos.ts` sigue sin importar Node.
- **Se mantiene**: sitio estático, buscador Orama con sinónimos y corrector, slugs y `redirecciones.json`, portadas Satori, tokens y contraste AA, `validate:build`, la regla de nada de relleno.
- **Se va**: el CSV, `SHEET_CSV_URL`, `SIGNUP_FORM_URL`.

### Errores

- Falla Turnstile o la Function: el borrador queda; "No se pudo enviar. Tocá de nuevo."
- D1 no responde en el build: **el build falla** y queda publicado el sitio anterior.
- Falla el Deploy Hook: la ficha queda aprobada y "Pendiente de publicar" con reintento.
- Límite de envíos por IP; imágenes máx. 10 MB, achicadas en el navegador antes de subir.

### Pruebas

- Vitest: esquema, limpieza, chequeos (duplicados, teléfono, logo), Functions contra D1 local (Wrangler).
- Playwright a 360 px: formulario completo, borrador, volver, errores; flujo de aprobación del panel.
- `validate:build`: ningún campo privado en `dist/`; las reglas actuales siguen.

## 8. Fases

Ver `ROADMAP.md` (tickets `EP-`). Resumen: 0 Cimientos · 1 Formulario + panel · 2 La ficha genial · 3 Siembra silenciosa (~200 fichas, por invitación) · 4 Red pyme a pyme · 5 Lanzamiento y prensa · Después.

## 9. Riesgos

- **Lanzar vacío**: mitigado con la fase 3 antes de la prensa.
- **El dueño como cuello de botella**: chequeos automáticos, aprobar en un toque, respuestas armadas; varios aprobadores en "Después".
- **Abandono por el logo obligatorio**: taller de logo + guía de tres caminos + borrador que se guarda.
- **Spam**: Turnstile, límite por IP, nada se publica sin aprobación.
- **Datos privados filtrados**: tabla aparte que el build no lee + chequeo en `validate:build`.
