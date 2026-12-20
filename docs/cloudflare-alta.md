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

## 7. El panel para revisar las fichas (fase 1C)

El panel está en `/admin`. La página no trae ninguna ficha: todo llega de `/api/admin/*`, y esas Functions solo responden si Cloudflare Access dejó pasar a la persona y su email está en la lista. Hasta que hagas estos pasos, el panel dice "El panel todavía no está configurado." y no muestra nada.

### 7.1 La tabla nueva

```bash
pnpm wrangler d1 migrations apply elegipyme --remote
```

Tiene que terminar con `0003_panel.sql ✅`. Suma la marca "pendiente de publicar" para las fichas aprobadas o editadas que todavía no salieron en el sitio.

La misma orden aplica `0004_pedidos.sql` (D-054): la tabla de los pedidos de cambio o baja que llegan desde `/pedir-cambio`. Aplicarla en la base real es del dueño. Sin ella, `POST /api/pedidos` responde 503 y el panel no muestra la sección "Pedidos de cambio o baja"; el resto anda igual.

### 7.2 La puerta (Cloudflare Access)

1. **Zero Trust** (hecho el 2026-12-19: el equipo es `tight-star-575c`, con ingreso por código al email, y la aplicación «Elegí Pyme panel» cubre `/admin` y `/api/admin` en `elegipyme-web.pages.dev`; cuando `elegipyme.org` esté en Cloudflare, sumá sus dos rutas a la misma aplicación. La primera vez pide elegir un nombre de equipo, por ejemplo `elegipyme`: es `ACCESS_EQUIPO`, sin `.cloudflareaccess.com`). El plan Free alcanza hasta 50 personas.
2. **Access → Applications → Add an application → Self-hosted**:
   - Nombre: `Elegí Pyme panel`.
   - Dos destinos (Public hostnames): `elegipyme.org` con ruta `admin`, y `elegipyme.org` con ruta `api/admin`. Si probás en `elegipyme-web.pages.dev`, sumá las mismas dos rutas con ese dominio.
   - Policy: **Allow**, regla **Emails**, con tu email (y el de quien te ayude a revisar).
   - Login: **One-time PIN** (te llega un código al email; no hace falta cuenta de Google).
3. Guardá y copiá el **Application Audience (AUD) Tag** de la aplicación: es `ACCESS_AUD`.
4. En la aplicación, **Settings → Cookies**: dejá **SameSite** en `Lax` y **HttpOnly** prendido (vienen así). Además, la Function rechaza todo POST a `/api/admin/*` que no venga del mismo dominio (`Origin`) con cuerpo JSON: un formulario de otro sitio no puede aprobar ni editar fichas aunque tengas la sesión abierta.
5. Si usás **Zaraz**, en **Zaraz → Settings → Blocked URLs** sumá `/admin*`. El panel ya no carga el contador de Web Analytics (muestra datos privados).

### 7.3 La publicación automática (Deploy Hook)

1. **Workers & Pages →** el proyecto **→ Settings → Builds → Deploy hooks → Add deploy hook**. Nombre: `panel`, rama: `main`.
2. Copiá la dirección que da: es `DEPLOY_HOOK_URL`. Es secreta (quien la tenga puede recompilar el sitio).

Cada vez que aprobás o editás una ficha publicada, el panel llama al hook y el sitio se recompila en unos minutos. Si el hook falla, la ficha queda "Pendiente de publicar" y el panel muestra el botón **Reintentar**. "Pendiente de publicar" se borra cuando Cloudflare acepta el pedido, no cuando termina el build: si un build falla, mirá **Deployments** y usá Reintentar.

### 7.4 Las variables

En **Settings → Variables and Secrets**, en Production:

- `ACCESS_EQUIPO`: el nombre del equipo del paso 7.2.
- `ACCESS_AUD`: el AUD Tag del paso 7.2.
- `ACCESS_EMAILS`: los emails que pueden usar el panel, separados por coma. Tienen que ser los mismos de la Policy: Access deja pasar y la Function vuelve a controlar.
- `DEPLOY_HOOK_URL`: la dirección del paso 7.3. Marcala como **Encrypt**.

Nuevo deploy y entrá a `/admin`: te pide el código por email y después muestra la cola.

## Medir las descargas de los datos abiertos

Los archivos estáticos (`/datos/fichas.json`, los `.md` por socio, `llms.txt` y `llms-full.txt`) no ejecutan JavaScript, así que Zaraz no los cuenta. Una vez que elegipyme.org esté en Cloudflare, mirá las descargas en Cloudflare → el dominio → Analytics → rutas más solicitadas. Ahí vas a ver cuánto se baja cada archivo, incluidas las visitas de agentes y rastreadores.

## 8. Los emails de aviso (fase 1D)

El sitio manda cuatro emails con Resend: al dueño cuando entra una ficha nueva, y a la pyme cuando la recibimos, cuando hay que corregir algo y cuando queda aprobada. Rechazar no manda email: eso se lo contás vos con **Escribirle**. Sin estas variables no se manda nada y todo lo demás anda igual. Si Resend falla, la ficha se guarda o la acción se hace igual; el error queda en los logs de la Function.

1. Creá una cuenta en resend.com. El plan gratis alcanza para empezar.
2. En **Domains → Add Domain** poné `elegipyme.org`. Resend te muestra unos registros DNS (SPF, DKIM y, si querés, DMARC). Cargalos en Cloudflare → el dominio → **DNS → Records**, tal cual, con el proxy apagado (nube gris). Volvé a Resend y tocá **Verify**; puede tardar unos minutos.
3. En **API Keys → Create API Key** elegí permiso **Sending access** solo para `elegipyme.org`. Copiá la clave: se ve una sola vez.
4. En Pages → **Settings → Variables and Secrets**, en Production:
   - `RESEND_API_KEY`: la clave del paso 3. Marcala como **Encrypt**.
   - `AVISOS_DE`: el remitente, por ejemplo `Entre Pymes <avisos@entrepymes.com.py>`. Tiene que ser del dominio verificado.
   - `AVISOS_DUENIO`: tu email, para el aviso de ficha nueva.
   - `AVISOS_RESPONDER` (opcional): adónde llegan las respuestas de las pymes. Si no lo cargás, llegan a `AVISOS_DUENIO`.
   - `PUBLIC_SITE_URL`: `https://elegipyme.org`. Los links de los emails se arman con esto.
5. Nuevo deploy. Cargá una ficha de prueba desde `/sumate/cargar` con tu email: te tienen que llegar el aviso de ficha nueva y el de "la recibimos". Después rechazala desde el panel.

## 9. Dominio entrepymes.com.py (EP-111, D-058)

El sitio ya usa `https://entrepymes.com.py` por defecto, pero el dominio todavía no está registrado. Estos pasos los hace el dueño:

1. Comprar entrepymes.com.py en nic.py.
2. En Cloudflare, agregar el sitio entrepymes.com.py y, en nic.py, poner los nameservers que te da Cloudflare.
3. En Pages (`elegipyme-web`), Custom domains: agregar entrepymes.com.py y www.entrepymes.com.py.
4. En Pages, Settings, Variables: cambiar `PUBLIC_SITE_URL` a `https://entrepymes.com.py` y volver a desplegar.
5. En Turnstile, agregar el dominio al widget.
6. En Access, agregar `entrepymes.com.py/admin` y `entrepymes.com.py/api/admin`.
7. Si usás Resend, verificar el dominio y cambiar el remitente.
8. `elegipyme-web.pages.dev` sigue andando, así que los QR ya impresos no se rompen.
