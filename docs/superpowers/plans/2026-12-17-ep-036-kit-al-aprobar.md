# EP-036 · Kit al aprobar: plan

**Objetivo:** que cada pyme aprobada tenga, además del cartel con QR, dos imágenes listas para compartir: una para Instagram (1080×1080) y otra para el estado de WhatsApp (1080×1920).

**Decisión:** D-033 (direcciones fijas `/<slug>/instagram.png` y `/<slug>/estado.png`, generadas siempre en el build).

## Tareas

- [x] `src/lib/portadas/kit.ts`: `imagenKit(socio, 'instagram' | 'estado')` con Satori + resvg + sharp. Color y trama del rubro, chip "SOCIO ASOMIPYMES · RUBRO" (solo en socios), nombre, actividad · ciudad, y una tarjeta blanca con el QR, el llamado ("Escaneá y pedí por WhatsApp" o "Escaneá y mirá lo que hacemos" si no hay WhatsApp) y el link corto. Reusa `cargarFuentes`, `svgTrama` y `el` de `portadas.ts`. El estado deja libres arriba y abajo para lo que pone la app.
- [x] `src/pages/[slug]/instagram.png.ts` y `estado.png.ts`: endpoints estáticos sobre `todosLosSocios()`.
- [x] `src/pages/[slug]/cartel.astro`: links para bajar las dos imágenes (no se imprimen).
- [x] `src/lib/alta/avisos/plantillas.ts`: el email de aprobada suma las dos direcciones.
- [x] Pruebas: `tests/kit.test.ts` (tamaños, llamado con y sin WhatsApp, nombre largo) y `tests/avisos-plantillas.test.ts` (links en el email).
- [x] Cadena completa en verde y revisión visual de las dos imágenes.
