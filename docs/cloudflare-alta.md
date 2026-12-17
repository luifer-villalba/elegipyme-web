# Cloudflare para el alta de pymes

Paso a paso para conectar el sitio a la base de fichas. No hace falta haber usado Cloudflare antes. Se hace una sola vez y lleva unos 20 minutos.

Necesitás:

- La cuenta de Cloudflare donde ya está publicado el sitio (Workers & Pages).
- Una compu con este repo y `pnpm install` hecho.

## 1. Crear la base de datos

1. En la terminal, dentro del repo: `pnpm wrangler login`. Se abre el navegador: aceptá.
2. Creá la base: `pnpm wrangler d1 create elegipyme`.
3. La respuesta muestra un `database_id` (letras y números con guiones). Copialo.
4. Abrí `wrangler.toml` y pegalo entre las comillas de `database_id = ""`. Guardá y subí el cambio.

## 2. Crear las tablas

```bash
pnpm wrangler d1 migrations apply elegipyme --remote
```

Te pregunta si querés seguir: respondé que sí. Tiene que terminar con `0001_alta.sql ✅`. Crea tres tablas:

- `fichas`: lo que se publica, con su estado (recibida, corrección, aprobada, rechazada).
- `privados`: contacto, RUC, cédula y razón social. **Nunca se publica**: el build no la lee.
- `eventos`: el historial de cada ficha (quién la aprobó, cuándo).

## 3. Crear el token de solo lectura

El build usa este token para leer las fichas aprobadas. Es de **solo lectura**: aunque alguien lo vea, no puede cambiar ni borrar nada.

1. En Cloudflare: arriba a la derecha, tu perfil → **My Profile → API Tokens → Create Token**.
2. Elegí **Create Custom Token**.
3. Nombre: `elegipyme build (solo lectura)`.
4. Permisos: **Account → D1 → Read**. Ningún otro.
5. Account Resources: **Include → tu cuenta**.
6. **Continue to summary → Create Token**. Copiá el token: se muestra una sola vez.

## 4. Cargar las variables en Pages

1. **Workers & Pages →** el proyecto del sitio **→ Settings → Variables and Secrets**.
2. En **Production**, agregá:
   - `CF_ACCOUNT_ID`: el id de tu cuenta. Está en la columna derecha de la página principal de Cloudflare, como **Account ID**.
   - `D1_DATABASE_ID`: el mismo id que pegaste en `wrangler.toml`.
   - `D1_TOKEN_LECTURA`: el token del paso 3. Marcalo como **Encrypt** (secreto).
3. Guardá y hacé un nuevo deploy (**Deployments → Retry deployment**).

Las tres van juntas. Si falta una, el build falla y dice cuál.

En producción (rama `main`), sin estas tres el build también falla: así nunca se publican las fichas de ejemplo por error. Si necesitás publicar sin D1 a propósito, agregá `PERMITIR_EJEMPLO` con el valor `1`.

## 5. Comprobar

Mientras no haya ninguna ficha aprobada, **el build falla** con "No hay ninguna ficha aprobada para publicar" y queda publicado el sitio anterior. Es a propósito: nunca se publica un directorio vacío.

Cuando haya fichas aprobadas, abrí `https://elegipyme.org/build-info.json`: tiene que decir `"fuente": "d1"`.

## 6. Recibir fichas del formulario (fase 1)

El formulario manda cada alta a `/api/solicitudes`, una Function que vive en el mismo proyecto de Pages (`functions/api/solicitudes.ts`). Hasta que hagas estos pasos responde "sin base" y no guarda nada: no se rompe nada si todavía no los hiciste.

### 6.1 Las tablas nuevas

```bash
pnpm wrangler d1 migrations apply elegipyme --remote
```

Tiene que terminar con `0002_solicitudes.sql ✅`. Suma lo que revisa la Function al recibir (chequeos), el registro de envíos por IP (solo un código, nunca la IP) y el padrón de socias, que por ahora queda vacío.

### 6.2 Dónde se guardan los logos y las fotos (R2)

1. **R2 Object Storage → Create bucket**. Nombre: `elegipyme-imagenes`. Cloudflare pide cargar una tarjeta para activar R2, aunque los primeros 10 GB por mes son gratis.
2. En el bucket, **Settings → Public access**: conectá un dominio propio, por ejemplo `imagenes.elegipyme.org` (hace falta que el dominio esté en Cloudflare). Mientras tanto podés activar la dirección `r2.dev`, que sirve para probar pero no para producción.
3. Anotá la dirección pública, sin barra al final: es `IMAGENES_URL`.

### 6.3 El captcha (Turnstile)

1. **Turnstile → Add widget**. Nombre: `Elegí Pyme alta`. Dominios: `elegipyme.org` y `elegipyme-web.pages.dev`. Modo: **Managed**. El formulario lo muestra solo si Cloudflare duda (`appearance: interaction-only`): casi todos no ven nada y, si hace falta, aparece un cuadrito para tocar arriba del botón Enviar. En modo Invisible no hay cuadrito y una persona que Cloudflare no reconoce queda afuera sin remedio.
2. Te da dos claves. La **site key** es pública: la usa el formulario. La **secret key** es secreta: es `TURNSTILE_SECRET`.

### 6.4 Conectar todo en Pages

1. **Workers & Pages →** el proyecto **→ Settings → Bindings**:
   - **D1 database**: nombre `DB`, base `elegipyme`.
   - **R2 bucket**: nombre `IMAGENES`, bucket `elegipyme-imagenes`.
2. **Settings → Variables and Secrets**, en Production:
   - `IMAGENES_URL`: la dirección del paso 6.2.
   - `TURNSTILE_SECRET`: la secret key del paso 6.3. Marcala como **Encrypt**.
   - `SAL_IP`: un texto largo al azar (por ejemplo, el que da `openssl rand -hex 32`). Marcala como **Encrypt**. Sirve para que el registro de envíos no permita volver a la IP. Si la cambiás, se reinicia el límite de envíos.
   - `PUBLIC_TURNSTILE_SITE_KEY`: la site key del paso 6.3. Es pública (va en la página). Mientras no esté, `/sumate` sigue con el botón de siempre y el formulario no se ofrece.
   - `PUBLIC_WHATSAPP_AYUDA` (opcional): el WhatsApp del gremio para "¿Te trabaste? Escribinos por WhatsApp". Sin número, no hay botón.
   Las dos `PUBLIC_` se leen al compilar: van también en **Production** y hacen falta para que el próximo deploy las tome.
3. Nuevo deploy (**Deployments → Retry deployment**).

Cada IP puede mandar hasta 5 altas por hora. Las imágenes pueden pesar hasta 10 MB cada una (40 MB todo el envío) y tienen que ser JPG, PNG o WebP.

## Medir las descargas de los datos abiertos

Los archivos estáticos (`/datos/fichas.json`, los `.md` por socio, `llms.txt` y `llms-full.txt`) no ejecutan JavaScript, así que Zaraz no los cuenta. Una vez que elegipyme.org esté en Cloudflare, mirá las descargas en Cloudflare → el dominio → Analytics → rutas más solicitadas. Ahí vas a ver cuánto se baja cada archivo, incluidas las visitas de agentes y rastreadores.

## Pendiente para las fases siguientes

Todavía no hace falta configurarlos; cada fase suma sus pasos acá.

- **Access**: la puerta de `/admin`, para que solo entres vos.
- **Deploy Hook**: para que aprobar una ficha recompile el sitio solo.
- **Resend**: los emails de aviso (ficha recibida, aprobada, a corregir).
