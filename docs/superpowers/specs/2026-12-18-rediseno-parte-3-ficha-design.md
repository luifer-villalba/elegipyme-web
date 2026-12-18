# Rediseño parte 3 · La ficha

Fecha: 2026-12-18. Estado: aprobada por mí, según el pedido del dueño del 18/12 ("lo que falte aprobar, decidí vos y contame al final").

## Problema

La ficha es "triste": fondo liso, títulos de sección sueltos, una sola columna de texto gris y nada que lleve a otras pymes cuando termina. La cabecera tiene buena información, pero se ve como un formulario.

## Diseño

### 1. El color del rubro manda

`article` lleva `--rubro` y `--rubro-claro` (de `rubros.ts`). Todo lo que acentúa la ficha usa esas dos variables: así cada ficha tiene su color, como la portada.

### 2. Cabecera

- La identidad (avatar, rubro, nombre, frase, marcas, "Desde" y lugar) queda sobre un panel `--rubro-claro` con radio grande que arranca debajo de la portada; el avatar sigue montado sobre la portada, con sombra.
- El rubro pasa a `PildoraRubro` (link a su rubro).
- Nombre en `.h1` (Bricolage, tamaño fluido).
- "Desde" y el lugar pasan a chips chicos con ícono.
- WhatsApp y la fila de acciones quedan igual (los botones secundarios ya son de color).

### 3. Secciones en tarjetas con ícono

- Nuevo `TituloFicha.astro` (`id`, `icono`, texto en slot): h2 `.titulo-seccion` con un círculo de 36 px en `--rubro` y el ícono blanco.
- Cada sección de la ficha (Qué ofrece, Ahora mismo, Armá tu pedido, Trabajos, Cómo comprar, Horarios y dónde, Confianza, Pasá el dato) va dentro de `.tarjeta p-5` con separación de 16 px; el fondo de la página bajo el artículo pasa a gris (`bg-gris`).
- Pyme a pyme sigue en banda oscura.
- Chips de productos en `--rubro-claro`.
- Íconos por sección: Qué ofrece → catalogo, Ahora mismo → abierto, Armá tu pedido → whatsapp, Trabajos → sello, Cómo comprar → regalo, Horarios y dónde → mapa, Confianza → sello, Pasá el dato → copiar. Si falta un ícono mejor, se agrega a `iconos.ts`.

### 4. "Otras pymes de {rubro}" al final

- Nuevo helper `otrasDelRubro(socio, socios, cantidad = 4)` en `src/lib/datos.ts`: mismo rubro, sin la propia ni las de muestra si la ficha no es de muestra; primero las de la misma ciudad, después el resto, en orden alfabético estable. Con test.
- Grilla de `TarjetaSocio` (`origen="ficha-otras"`), más un link "Ver todas de {rubro}" a `/rubro/{slug}`. Sin otras, no hay sección.

### 5. Qué no cambia

Datos, islas (ahora, pedido, barra de WhatsApp, copiar), JSON-LD, analítica, `validate:build`, portadas y el contrato de la ficha. La factura por defecto es la parte 5.

## Pruebas

Test del helper `otrasDelRubro`; cadena completa; capturas del pliegue de una ficha real y una de muestra a 390 y 1440.
