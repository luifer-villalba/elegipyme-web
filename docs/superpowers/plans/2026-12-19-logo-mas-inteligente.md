# Plan: subir logo más inteligente

Pedido por el dueño el 19/12/2026 (puntos 1, 2 y 3). Aprobado por el dueño el 19/12/2026.

Problema: mucha gente (y gente grande) sube cualquier cosa como logo: un PNG blanco sin fondo
(queda invisible, caso Shopping Glass), la foto de un volante con mucho borde, o una foto de
costado. El taller del logo (`src/islands/formulario/logo.ts`, `imagenes.ts`, cuentas en
`src/lib/alta/formulario/recorte.ts`) ya recorta en cuadrado, achica a 800 × 800, avisa si es
chico y tiene un botón "fondo blanco" apagado por defecto.

Objetivo: que el logo salga bien sin que la persona tenga que saber nada.

## Reglas para todas las tareas

- La lógica va en funciones puras en `src/lib/alta/formulario/` (sin canvas ni DOM), con
  tests unitarios. La isla solo lee píxeles, llama a esas funciones y dibuja.
- Español con voseo; textos cortos para el celular. Controles de 44 px.
- JS mínimo: nada de librerías nuevas.
- Lo que el servidor ya controla (`src/lib/alta/imagen.ts`) no se toca.
- Cada tarea corre `pnpm lint && pnpm check && pnpm test && pnpm build && pnpm validate:build`
  y las e2e del alta, y hace su commit.

## T1. Siempre con fondo, y oscuro si el logo es claro

- Función pura `fondoParaLogo(pixeles: Uint8ClampedArray): 'ninguno' | 'blanco' | 'oscuro'`:
  - `'ninguno'` si casi no hay píxeles transparentes (alfa < 250 en menos del 2 %).
  - Si hay transparencia: mirar la luminancia media de los píxeles visibles (alfa ≥ 128).
    Claro (luminancia relativa > 0,6) → `'oscuro'`; si no → `'blanco'`.
- La isla calcula esto al abrir la imagen (sobre una copia achicada a ≤ 200 px para que sea
  rápido) y lo usa como fondo inicial. El lienzo del recorte, la vista en tres tamaños y el
  blob final usan el mismo fondo.
- El botón "fondo blanco" pasa a un selector de fondo de tres opciones (Blanco · Oscuro ·
  Sin cambiar, la última solo si la imagen no tiene transparencia) para corregir la elección
  automática. El oscuro sale de un token (`tinta`) vía `colores.ts`.
- `dibujarLogo` recibe el fondo en vez del booleano. Nunca sale un logo con transparencia.
- Tests: logo opaco → ninguno; blanco transparente → oscuro; negro transparente → blanco;
  imagen totalmente transparente → blanco (no rompe).

## T2. El recorte arranca ajustado al logo

- Función pura `cajaContenido(pixeles, ancho, alto): { x, y, ancho, alto } | undefined`: el
  rectángulo de lo que no es fondo. Fondo = transparente, o del color de las esquinas (las 4
  esquinas parecidas, tolerancia ~ 24 por canal). Ignora ruido: una fila o columna cuenta
  si tiene más de 0,5 % de píxeles de contenido.
- `recorteAjustado(caja, ancho, alto)`: un `Recorte` centrado en la caja, con un margen del
  8 % y el zoom necesario para que entre entera (nunca menos que zoom 1 si la caja ya ocupa
  casi todo). Si no hay caja o la caja es casi la imagen entera → `recorteInicial`.
- La isla lo usa al abrir la imagen. Un botón "Ver la imagen entera" vuelve a `recorteInicial`.
- Tests: logo chico en el medio de un volante blanco → recorte ajustado; foto sin fondo
  uniforme → recorte inicial; caja pegada al borde → recorte dentro de la imagen.

## T3. Girar

- Botón "Girar" (gira 90° a la derecha cada toque), al lado de los de zoom. Se gira la
  imagen (un `ImageBitmap` nuevo dibujado rotado), se recalcula fondo y recorte ajustado.
- `createImageBitmap` ya respeta la orientación EXIF; el botón es para fotos que igual quedaron
  de costado. Verificarlo en `abrirImagen` y dejarlo explícito (`imageOrientation: 'from-image'`).
- La rotación guardada no hace falta: se guarda el blob final, como hoy.
- Test unitario de la cuenta de medidas al girar (ancho ↔ alto); e2e: subir una imagen
  apaisada, tocar "Girar" y comprobar que la vista previa cambió.

## T4. Cierre

- e2e en el alta con un PNG blanco transparente: la vista previa no queda invisible
  (el fondo elegido es el oscuro).
- Decisión D-0XX (el número que siga) en `docs/decisiones.md` y ticket EP- en `ROADMAP.md`.
- Actualizar la ayuda del paso del logo en `/sumate/cargar` si menciona el fondo blanco.
