# Estilo A (inspirado en Too Good To Go) y sitio sin emojis: diseño

Fecha: 20/12/2026. Estado: **aprobado por el dueño (20/12/2026)**.

Maqueta aprobada: canvas "Estilo inspirado en Too Good To Go: propuesta", tableros `inicio-tg-a` y `ficha-tg-a`
(https://claude.ai/artifact/HxJGNR5p8EQ2Cfsuvh58Ai). Review: `.ux-review/estilo/review.md`.

## Qué pidió el dueño

- "la app siento que es re fea y generica". Rechazó "sobrio y cálido" y eligió Too Good To Go como referencia.
- De la maqueta: "Me gusta la opcion A" (20/12/2026).
- "Por favor dejemos de usar emojis de celular que se ven horribles" (19/12/2026).

## Decisiones nuevas

- **D-056, estilo A.** En cada bloque manda un solo color, que lo ocupa de lado a lado. Los titulares van angostos y en mayúscula, y hay una frase grande de peso normal. Se suman cintas que se mueven, botones píldora planos que repiten dos CTA, y logos que se montan sobre el borde del bloque.
  - Cambia D-043 en las sombras: el sitio pasa a ser plano y solo llevan sombra los logos montados.
  - Cambia D-043 en los radios: los botones y los chips pasan a píldora; las tarjetas siguen entre 8 y 28 px.
  - Reemplaza el degradé del hero de D-055 por terracota plana.
  - La estructura del inicio de D-055 sigue y se le agregan las cintas.
- **D-057, sin emojis.** El sitio no usa emojis en ningún lado, solo los íconos de línea de `src/components/iconos.ts`. Reemplaza "emojis con texto al lado" de D-043 y "emojis con texto" de D-048.

## Alcance

- **Todo el sitio** recibe lo general: el fondo crema, los titulares nuevos, los botones píldora, la clase `.frase` y el fin de los emojis.
- **El inicio y la ficha** cambian de forma, según la maqueta A.
- **El resto** (rubro, ciudad, buscar, sumate, blog, panel) queda con su forma de hoy y hereda lo general. Si alguna página necesita más, va en otro plan.
- La ficha en dos columnas es la Tarea 9 del plan `2026-12-19-cambios-de-ficha`. Este plan la absorbe: allá se marca "Pasa al plan de estilo A". La Tarea 10 ("Completá tu ficha") se queda allá.
- No cambia nada del nombre: si después se hace el cambio a Entre Pymes, el estilo se mantiene.

## Lo general

### Colores (`tokens.css`)
- En claro, `--color-papel` pasa de `#F6F5FB` a la crema `#FAF4EE`. En oscuro queda `#121022`.
- Los contrastes que anotan los comentarios de `tokens.css` se vuelven a medir sobre la crema y se corrigen.
- Salen `hero-desde` y `hero-hasta`: el bloque del hero usa `accion`.
- No cambia ningún otro color. `marca` sigue solo en el logo y en el sello.

### Tipografía
- La fuente se importa con el eje de ancho: `@fontsource-variable/bricolage-grotesque/wdth.css` en lugar del import por defecto. El plan confirma que el archivo trae también el eje de peso.
- **`.titular`, `.h1` y `.h2`:** Bricolage 800, `font-stretch: 75%`, en mayúscula, interlineado 0,92 y tracking 0.
  - Tamaños fluidos: `.titular` de 2,75 rem a 8,25 rem.
  - A 360 px, "¿QUÉ ESTÁS BUSCANDO?" entra en dos líneas sin cortar palabras.
- **Mayúsculas:** solo en titulares y cintas. Nunca en párrafos, botones ni etiquetas.
- **`<b>` del titular:**
  - Sobre crema, blanco o gris queda como hoy: terracota con el subrayado `sol`.
  - Sobre terracota, rubro o tinta va en `sol`, sin subrayado.
- **`.frase`, nueva:** Bricolage 500, ancho normal, de 1,75 rem a 3 rem e interlineado 1,1. Es la frase grande de cada bloque.

### Botones y chips
- `.boton` y `.chip` pasan a píldora (`border-radius: 999px`) y quedan planos, sin sombra. El alto mínimo sigue en 44 px.
- Variantes del botón:
  - terracota con texto blanco;
  - WhatsApp con texto blanco;
  - crema con texto tinta (para usar sobre terracota);
  - blanco con texto tinta;
  - borde tinta.
- Cada bloque de llamado lleva a lo sumo dos botones.

### Cinta (`src/components/Cinta.astro`, nueva)
- Props: `items: string[]`, `tono: 'tinta' | 'terracota' | 'coral'` y `tamano: 'normal' | 'gigante'`.
- **Cómo se mueve:** con una animación de CSS, sin JavaScript. La lista va dos veces para que el giro no se corte.
- **Accesibilidad:** la cinta entera lleva `aria-hidden="true"`. Lo que dice siempre está también en otra parte de la página, o es decorativo.
- **`prefers-reduced-motion: reduce`:** la cinta queda quieta y lo que no entra se corta.
- **Separador:** entre ítem e ítem va un punto de color. En la cinta de rubros, cada punto lleva el color de su rubro.
- **Sin relleno:** con menos de 4 ítems, la cinta no se muestra.

### Sin emojis
- Se sacan los emojis de estos seis archivos y se cambian por un `Icono` o por solo texto:
  - `src/data/que-es.ts`
  - `src/pages/ciudad/[ciudad]/index.astro`
  - `src/pages/sumate/cargar.astro`
  - `src/islands/tema.ts`
  - `src/pages/pedir-cambio.astro`
  - `src/pages/sumate.astro`
- El botón del tema muestra un ícono de luna o de sol con su texto ("Usar modo oscuro" o "Usar modo claro").
- Los íconos que falten (luna, sol, azar y tienda) se suman a `iconos.ts` con el mismo trazo.
- **Regla que se controla sola:** `validate:build` frena si aparece un emoji en el HTML de `dist/`. El control busca los rangos Unicode de pictogramas, `Extended_Pictographic`. Quedan afuera los caracteres de texto como "·" y "→".

## El inicio (maqueta `inicio-tg-a`)

Este es el orden de arriba hacia abajo. Todo lo que hoy sale de datos sigue saliendo de datos.

1. **Encabezado:** el de hoy, sobre crema.
2. **Hero:** bloque terracota plano, de lado a lado.
   - La volanta es la de hoy (`volantaInicio`) y el titular, "¿Qué estás **buscando?**".
   - Después va el buscador blanco en píldora y "Probá con" en chips crema.
   - En la computadora (lg o más), 3 logos de pymes al azar se montan sobre el borde de abajo, un poco girados. Si la pyme tiene logo, va el logo; si no, sus iniciales con `Avatar`. Esos 3 logos no salen en el celular.
3. **Cinta de rubros:** tinta, con los nombres de los 18 rubros y sus puntos de color.
4. **Frase:** "Las pymes de Paraguay, a un WhatsApp de distancia. Sin registrarte." Todo está en `docs/claims.md`.
5. **Pasos:** los 3 de hoy ("Buscá", "Elegí la pyme", "Escribile por WhatsApp"), cada uno con su ícono de línea grande y el titular angosto.
6. **Al azar:** "Pymes que **capaz no conocías.**", con 3 tarjetas (una debajo de otra en el celular) y "Mostrame otras" como botón de borde.
   - **Tarjeta de pyme (versión 2, 20/12/2026):** primero conocerla, después escribirle. Es una sola tarjeta para todo el sitio: inicio, "Otras pymes" de la ficha y las listas de rubro, ciudad y búsqueda. Tablero "Tarjeta de pyme, versión 2" del canvas.
     1. Franja del color del rubro (84 px) con el ícono de `rubros.ts` y el nombre del rubro arriba a la derecha, en `blanco`. Si la pyme tiene foto de portada, la foto va en la franja.
     2. Logo o iniciales (`Avatar`, 68 px) montados sobre el borde de la franja, con sombra.
     3. Nombre (800). Debajo, la frase (`especialidad`) en negrita, cortada a 2 líneas; si es igual al rubro, no sale. Después, la descripción en gris, cortada a 3 líneas; si es igual a la frase, no sale. Sin frase, la descripción va directo bajo el nombre (hoy 169 de las 200 fichas de ejemplo tienen descripción y ninguna tiene frase). En los resultados de búsqueda manda `fraseBusquedaHtml`: el texto donde está lo buscado, con `<mark>`.
     4. Hasta 3 productos (`servicios`) en chips chicos y "+N" si hay más.
     5. Hasta 3 datos con ícono de línea, en este orden y solo si hay dato: ciudad y barrio (o, sin ciudad, hasta dónde envía), "Abierto ahora" o "Cerrado" si cargó horario (lo pone la isla `ahora.ts`; sin JS, la línea no sale), "Da factura" y "Desde {año}".
     6. Sello de socio, como hoy.
     7. Abajo, separado por un filete: "Ver ficha" con flecha en `accion-texto` y, a la derecha, WhatsApp como botón redondo de 44 px con el ícono, `aria-label` "Escribile por WhatsApp a {nombre}". Si la pyme no tiene WhatsApp, el botón no sale.
     - Toda la tarjeta es el link a la ficha (el link del nombre se estira con `::after`); el botón de WhatsApp queda por encima y es su propio link.
     - Las tarjetas de una fila miden lo mismo y "Ver ficha" queda siempre abajo.
7. **Por rubro:** "¿Ya sabés **el rubro?**", con 6 tiles del color del rubro, cada uno con su ícono de `rubros.ts`, el nombre y la cantidad, más "Los 18 rubros".
8. **Cinta de socios, gigante y coral:** volanta "Ya están en Elegí Pyme" y los nombres de las pymes publicadas. Se muestra con 4 nombres o más.
9. **Llamado final:** bloque terracota con la volanta "Tu ficha, sin costo", el titular "Que te encuentren **por lo que vendés**" y la frase "Gratis para siempre, para cualquier pyme: link corto, botón de WhatsApp y un cartel con QR para el mostrador.".
   - Botones: "Quiero mi ficha gratis" (crema) y "Publicar mi pedido" (borde blanco).
   - El llamado de pedido de hoy queda como segundo botón de este bloque. La maqueta no lo tenía, pero D-055 lo pide.
10. **Pie:** el de hoy, sobre tinta.

## La ficha (maqueta `ficha-tg-a`)

1. **Cabecera:** bloque de lado a lado en el color plano del rubro, con todo el texto en blanco.
   - Arriba va el rubro con su ícono. Después, el nombre como `.h1`.
   - El nombre baja de tamaño si tiene más de 24 caracteres y nunca pasa de 3 líneas.
   - Abajo van una píldora con la ciudad y el sello si es socia.
   - **Trama:** en la computadora ocupa el tercio derecho del bloque, detrás del logo; en el celular, una franja de 24 px arriba del bloque. El texto nunca va sobre la trama.
   - **Logo:** el logo, o las iniciales con `Avatar`, va grande y se monta sobre el borde de abajo del bloque, con sombra.
2. **Cinta tinta:** con lo que haya entre lo que ofrece (corto), la ciudad, el rubro y "Escribile por WhatsApp". Si son menos de 4 ítems, no se muestra.
3. **Dos columnas en la computadora** (lo que era la Tarea 9 de cambios de ficha):
   - Izquierda: los bloques de hoy, en el orden de hoy (Lo que ofrece, horarios, pedido, etc.), más "Pasá el dato" con el QR.
   - Derecha: la tarjeta de contacto, fija al bajar.
   - En el celular, una sola columna, con el contacto primero y la barra de WhatsApp de hoy.
4. **"Otras pymes de {rubro}":** las tarjetas del inicio, hasta 4. Si no hay otras, la sección no sale.

Las reglas de siempre: si falta un dato no hay fila ni sección, y nada de esto toca los datos privados.

## Modo oscuro

- La crema solo existe en claro.
- En oscuro, la cinta tinta pasa a `superficie` con borde, para que no desaparezca sobre el fondo.
- Los bloques terracota y de rubro no cambian, porque su texto ya es blanco.
- `e2e/oscuro.e2e.ts` suma el inicio y la ficha nuevos.

## Documentos que cambian

- `docs/decisiones.md`: entran D-056 y D-057. D-043, D-048 y D-055 se marcan "Cambiada por" en la parte que corresponde.
- `docs/direccion-visual.md`: tipografía, botones, cintas y la sección sin emojis.
- `CLAUDE.md`: la línea de "Diseño colorido" pasa a decir "íconos de línea, sin emojis" y "sin sombras salvo logos montados". La de radios agrega "botones y chips en píldora".

## Cómo se prueba

- `pnpm test`, `pnpm validate:build` (con el control nuevo de emojis) y los e2e de hoy, todos en verde.
- E2e nuevo: con `reducedMotion: 'reduce'`, la cinta no tiene animación.
- E2e nuevo: a 360 px el inicio y la ficha no tienen scroll horizontal.
- Capturas a 360 y a 1280 px del inicio y de la ficha de `andres-giammarinaro`, comparadas con los tableros A del canvas.
- Casos borde:
  - un nombre largo como "Potencial Humano S.A.";
  - una pyme sin logo;
  - un rubro sin otras pymes;
  - pocas pymes publicadas, para ver que la cinta de socios no sale.

## Riesgos

- Los titulares angostos en mayúscula cansan si son largos. Por eso tienen que ser cortos; la bajada lleva el resto.
- La cinta en movimiento puede distraer. Por eso va a lo sumo una por pantalla en el celular y se frena con `prefers-reduced-motion`.
- La crema cambia el fondo de todas las páginas, incluidas las que no se rediseñan. Se mira cada una a 360 px.
