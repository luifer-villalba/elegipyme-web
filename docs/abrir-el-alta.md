# Abrir el formulario a todas las pymes (EP-082)

Prender el alta es cargar una clave (D-021). Esta es la lista para hacerlo y para aguantar una ola de altas.

## Antes de prenderlo

Todo está en `docs/cloudflare-alta.md`:

1. Migraciones 0001, 0002 y 0003 aplicadas en la D1 remota.
2. R2 con `IMAGENES_URL` en https.
3. Turnstile: `TURNSTILE_SECRET` (secreta) y `PUBLIC_TURNSTILE_SITE_KEY`.
4. Access sobre `/admin` y `/api/admin`, probado con un login real.
5. `DEPLOY_HOOK_URL` (secreta).
6. Resend (`RESEND_API_KEY`) y el dominio de los avisos.
7. Una prueba completa: cargar una ficha de prueba, aprobarla, verla publicada y borrarla.

## Prenderlo

Cargá `PUBLIC_TURNSTILE_SITE_KEY` en Pages y volvé a publicar. Desde ahí `/sumate` ofrece el formulario. Para apagarlo, sacá la clave y volvé a publicar: lo ya recibido queda en el panel.

## Qué frena una ola (ya está en el código)

| Qué | Dónde | Valor |
|---|---|---|
| Captcha en cada envío | `functions/api/solicitudes.ts` | Turnstile |
| Envíos por IP (la IP se guarda con hash) | `src/lib/alta/recibir.ts` | `MAX_ENVIOS_POR_HORA` = 5 |
| Pedido demasiado grande | `src/lib/alta/recibir.ts` | `MAX_BYTES_PEDIDO` = 40 MB |
| Repetidas y padrón de socias | `src/lib/alta/chequeos.ts` | se marcan en el panel, no se rechazan solas |
| Un build por aprobación | `src/lib/alta/panel/publicar.ts` | si se publicó hace menos de 10 minutos, espera (D-040) |

## Cómo aprobar una tanda

1. En el panel, filtrá "Recibidas". Las que tienen chequeos marcados (repetida, nombre parecido) van primero.
2. Aprobá, pedí corrección o rechazá con los motivos armados. El mensaje a la pyme sale solo y por WhatsApp se arma con un toque.
3. La primera aprobación publica. Las siguientes, si son en menos de 10 minutos, quedan "sin publicar".
4. Al terminar la tanda, tocá **Publicar ahora**: arma el sitio una sola vez con todas.

Cloudflare Pages gratis da 500 builds por mes. Con tandas, una ola de 100 altas son unos pocos builds, no 100.

## Respuestas armadas

Los motivos de corrección y de rechazo están en `src/lib/alta/panel/estados.ts`, y el texto de los avisos en `src/lib/alta/avisos/plantillas.ts`. Si una pregunta se repite en la ola, sumala ahí y no la contestes a mano cada vez.
