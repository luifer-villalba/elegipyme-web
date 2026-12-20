# Plan: cualquiera carga una pyme; el dueño pide un cambio o la baja

Fecha: 2026-12-19. Lo pidió el dueño: "como Google Maps". Cualquiera puede cargar una pyme, sea suya o no, y quien es dueño del negocio puede pedir un cambio o que la saquen. El pedido llega al panel con un formulario, que fue lo que eligió el dueño en lugar de WhatsApp.

Base: el commit e0f6799 de dev, donde el alta ya no pide cédula ni RUC (D-053).

## Reglas para todas las tareas

- **Datos privados.** El contacto de quien pide (WhatsApp o email) es privado. Se guarda en D1 y nunca llega a `dist/` ni a la analítica: a la analítica va solo el slug. La clave se suma a `campos-privados.json`, así `validate:build` la frena si aparece en el sitio compilado.
- **Turnstile y límite por IP.** Se reusan los de `recibirSolicitud` (`src/lib/alta/recibir.ts`): el mismo verificador, el hash con `SAL_IP` y el mismo tope por hora.
- **Panel.** Detrás de Access, igual que `/api/admin/*`. La aplicación de Access ya cubre `/api/admin`.
- **Baja.** Se hace con la acción **Rechazar** que el panel ya tiene para las fichas aprobadas (`estados.ts`): no se agrega ninguna acción nueva.
- **Sin relleno.** Si la ficha no tiene slug, no hay link de pedido.
- **Idioma y forma.** Voseo, controles de 44 px, mobile-first a 360 px, JS solo en islas chicas.

## [x] T1. Tabla y lógica de los pedidos

- `migrations/0004_pedidos.sql`: tabla `pedidos` con estas columnas:
  - `id` TEXT PK
  - `slug` TEXT NOT NULL
  - `motivo` TEXT con CHECK de `cambio`, `baja` u `otro`
  - `mensaje` TEXT, de hasta 500 caracteres
  - `contacto` TEXT NOT NULL
  - `estado` TEXT con CHECK de `nuevo` o `atendido`, por defecto `nuevo`
  - `ip_hash` TEXT
  - `creado` TEXT
  - un índice por `estado`
- `src/lib/pedidos/`:
  - un esquema Zod para el pedido; el slug tiene que existir entre las fichas aprobadas de D1;
  - `recibirPedido(request, deps)`, armada como `recibirSolicitud`;
  - las pruebas unitarias: pedido válido, sin Turnstile, slug desconocido, contacto vacío, mensaje largo y tope por IP.
- `functions/api/pedidos.ts`: POST, un adaptador fino como `functions/api/solicitudes.ts`.

## [x] T2. Página y link en la ficha

- `src/pages/pedir-cambio.astro`: página estática; el slug llega como `?ficha=<slug>`. Sumar `pedir-cambio` a los slugs reservados.
- La página tiene el nombre de la pyme (lo pone la isla a partir de `/slugs.json` o del índice) y estos campos:
  - **¿Qué necesitás?**: "Cambiar un dato", "Que saquen la ficha" u "Otra cosa";
  - **Contanos** (opcional);
  - **Tu WhatsApp o email para responderte**;
  - Turnstile y el botón **Enviar**.
- Una isla chica, `src/islands/pedido-cambio.ts`.
  - Al enviar bien: "Listo. Lo vamos a revisar y te escribimos."
  - Si el sitio no tiene Turnstile configurado, la página no ofrece el formulario, igual que `/sumate`.
- En cada ficha, al final y en texto chico: **"¿Es tu negocio? Pedí un cambio o que la saquemos"**, con link a `/pedir-cambio?ficha=<slug>`.
- e2e:
  - el link está en la ficha;
  - el formulario manda el POST con `slug`, `motivo` y `contacto`, con la ruta interceptada;
  - a 360 px no hay scroll horizontal;
  - pasa el contraste en claro y en oscuro.

## T3. Los pedidos en el panel

- `GET /api/admin/pedidos`: lista los pedidos nuevos primero, con el nombre de la pyme y el id de su ficha.
- `POST /api/admin/pedidos/[id]`: `{ accion: 'atendido' }`.
- En `/admin`, una sección **"Pedidos de cambio o baja"**. Cada pedido muestra:
  - la pyme, el motivo, el mensaje, el contacto y la fecha;
  - un botón **"Abrir ficha"**, que lleva a la ficha en el panel, donde se edita o se rechaza;
  - un botón **"Marcar atendido"**.
- Las pruebas unitarias de las Functions; e2e del panel con D1 simulada, como `e2e/panel.e2e.ts`.

## T4. El formulario de alta acepta pymes de otros

- `/sumate` y `/sumate/cargar` pasan de "Cargá tu pyme" a un texto que invite a cargar la propia o una que conozcas. Ejemplo: "Cargá una pyme. Es gratis." con la bajada "La tuya o una que conozcas. La revisamos antes de publicarla."
- Pregunta nueva, obligatoria: **"¿Es tu negocio?"** (Sí / No, la conozco). Va al esquema de privados como `esDueno` y el panel la muestra.
- Ajustar `docs/claims.md`, si hace falta, y `que-es.ts`, para decir que la ficha la puede cargar cualquiera y que el dueño puede pedir cambios o la baja.

## T5. Cierre

- `docs/decisiones.md`, D-054: cualquiera carga y el dueño pide un cambio o la baja con un formulario al panel.
- ROADMAP con el ticket nuevo; `docs/cloudflare-alta.md`, con la migración 0004.
- La cadena completa y los e2e.
- Aplicar la migración 0004 en la D1 real es del dueño: `pnpm wrangler d1 migrations apply elegipyme --remote`. Sin ella, el POST responde 503 y el panel muestra la sección vacía con un aviso, no un error.

## Fuera de este plan

- Avisos por email de pedidos nuevos: esperan a Resend.
- Cómo se verifica una pyme ("Verificada", D-011): espera al dueño (ver D-053).
