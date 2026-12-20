# Reporte del modo nocturno · 20/12/2026

(El reporte anterior, del 18/12, quedó en la historia de git.)

## 1. Resumen

- El estilo A quedó completo en `dev`: las 10 tareas del plan, con una revisión final independiente. Arreglé sus 3 hallazgos importantes y 2 de los menores.
- Hay 10 notas nuevas en el blog, todas en borrador, esperando que las apruebes.
- El sitio ya se llama **Entre Pymes**: nombre, dominio entrepymes.com.py por defecto, logo de la ronda, favicon, íconos y documentos (D-058, EP-110). Todavía falta que registres el dominio (EP-111). No hice push ni deploy.

## 2. Qué se hizo, por paso

Todo está en la rama `dev`; `main` no se tocó.

**Estilo A** (plan `docs/superpowers/plans/2026-12-20-estilo-a.md`, D-056 y D-057)

| Paso | Commit |
|---|---|
| Spec y plan | `430f78b`, `89dec2f`, `59850b6`, `f7d3481` |
| T1 Crema y titulares angostos | `1fe5aff` |
| T2 y T3 Botones en píldora, sin sombras y sin emojis (en un solo commit) | `9f9eb68` |
| T4 Cinta que se mueve | `37038e8` |
| T5 Tarjeta de pyme v2 | `8323c98` |
| T6 Inicio en 10 bloques | `e3da44e` |
| T7 Ficha en dos columnas | `17f8a65` |
| T8 Modo oscuro del estilo A | `cbfc330` |
| T9 e2e de movimiento reducido y 360 px | `5b70cdc` |
| T10 Documentos (D-056, D-057, guía visual, EP-109) | `2da126a` |
| Arreglos de la revisión final | `90b6a1c` |

**Blog:** 10 notas nuevas en borrador (`78e2c7f`), pensadas para que el sitio aparezca en más búsquedas.

**Entre Pymes** (plan `docs/superpowers/plans/2026-12-19-entre-pymes.md`)

| Paso | Commit |
|---|---|
| T1 Nombre, dominio y textos, con un control en `validate:build` contra el nombre viejo | `3e32d83` |
| T2 Logo de la ronda, favicon, ícono de Apple y manifiesto (incluye el theme-color, M1) | `840d18d` |
| T3 Carteles, stickers y portadas | sin commit propio: las portadas (Satori) no dibujan el logo ni el nombre, y el cartel y los stickers usan `Logo.astro`, así que cambiaron con T2 |
| T4 D-058, EP-110 y EP-111, y los pasos del dominio | `c8ed2de` |

## 3. Decisiones tomadas y por qué

Están completas en `.superpowers/sdd/2026-12-20-estilo-a/progress.md` (líneas que empiezan con "Ruling"). Las que más importan:

- **Números.** El plan de Entre Pymes pedía D-056 y EP-109, pero esos números ya los había tomado el estilo A. El cambio de nombre quedó como **D-058**, y los tickets como **EP-110** (el cambio de nombre) y **EP-111** (conectar el dominio).
- **Ejecución en línea.** Hice las tareas en esta conversación, con pruebas y un commit por tarea, sin revisión independiente por tarea. Así lo pediste ("seguí nomás"). Al final pasé una revisión completa del estilo A con otro agente.
- **"Pymes" va en azul.** Así lo dice el plan aprobado. Mi nota del 19/12 decía terracota. Si lo querías en terracota, es cambiar una clase en `src/components/Logo.astro`.
- **El rojo `marca` va solo en el sello.** El logo usa los colores nuevos `logo-rojo` y `logo-azul`. En el pie y en modo oscuro usa sus variantes claras (#F0473A y #5B8DEF).
- **Lo interno no cambió de nombre:** el proyecto de Pages `elegipyme-web`, la D1, el R2, el repo, `wrangler.toml`, la clave `elegipyme:borrador`, el host de prueba `elegipyme.test` y los slugs. Así no se rompe ningún QR impreso.
- **Cinta de la ficha.** Ahora dice "Escribile por WhatsApp" (solo si la pyme tiene WhatsApp) en lugar de "Desde {año}". El año volvió a verse en la cabecera, como una píldora. Esto reemplaza una decisión mía anterior, por la revisión.
- **Ficha en el celular.** Puse una franja gris de 56 px entre la cabecera y la cinta, para que el logo montado no tape la cinta.
- **Barra del navegador.** En claro, el color de la barra (theme-color) es la crema del fondo y no el lila viejo.

## 4. Hallazgos

- **Revisión final del estilo A**, hecha por otro agente sobre `main..2da126a`. Encontró 3 hallazgos importantes y 8 menores. El informe completo quedó en `/tmp/claude-1000/s/476606478603/scratchpad/revision-estilo-a-informe.md`, que se puede borrar. Arreglé:
  - I1: "Desde {año}" solo aparecía en la cinta, que el lector de pantalla no lee.
  - I2: la sección "Ya están en…" no tenía contenido para el lector de pantalla. Ahora lleva una lista oculta con los nombres.
  - I3: el logo de la ficha tapaba la cinta en el celular.
  - M1: el theme-color seguía en lila.
  - M2: quedaba un `aside` de Contacto vacío cuando la ficha no tiene ningún dato de contacto.
- **Quedan sin arreglar** (son de diseño o de medición, y ninguno rompe nada hoy):
  - M3: los logos del hero salen siempre en el mismo orden, no muestran iniciales y se descargan en el celular aunque no se vean.
  - M4: si la pyme no tiene ciudad, la tarjeta solo dice hasta dónde envía cuando envía a todo el país. No dice "Envía a Central" ni "Envía a N ciudades".
  - M5: el logo de la tarjeta mide 62 px y la spec pide 68 px.
  - M6: la crema aparece en modo oscuro (la píldora de la ciudad, la volanta del hero y `boton-crema`), y la spec dice que la crema es solo del modo claro.
  - M7: `portadaCabecera` ya no se usa, y el build sigue generando la portada de tipo "ficha" para cada socio.
  - M8: el JSON del inicio y el índice del buscador crecen con los datos de la tarjeta. El índice pasó de 77 a 96 kB.
- El detector de contraste del e2e también revisa el texto oculto para lectores de pantalla (`sr-only`). No lo cambié: le di a esa lista un color con buen contraste.
- Los logos externos de los socios (asomipymes.org.py) salieron en blanco en las capturas. Probablemente es porque este entorno no tiene red hacia ese dominio.

## 5. Qué falló y cómo quedó

- **Las capturas daban 404** porque las rutas tenían una barra al final y el sitio no la usa. Lo arreglé en el script y en `e2e/estilo-a.e2e.ts`.
- **En la primera corrida del e2e del estilo A fallaron 4 pruebas:**
  - Tres esperaban el color de fondo viejo. Las pasé a la crema, como pide la spec; no es aflojar la prueba.
  - Una era un problema de contraste real en la volanta sobre coral. La arreglé.
  - Después pasaron 61 de 61.
- **En el e2e de Entre Pymes fallaron dos pruebas del theme-color.** Edité la prueba mientras corría un build viejo. Al volver a correrlo con el build nuevo, pasaron.
- **Una prueba de contraste falló por la lista oculta** de I2. Lo arreglé dándole el color tinta.

## 6. Pendientes y decisiones que esperan por vos

1. **Registrar entrepymes.com.py** y conectarlo. Son 8 pasos, en `docs/cloudflare-alta.md`, sección 9 (EP-111). Hasta que lo hagas, las URL canónicas, el sitemap y el JSON-LD apuntan a un dominio que todavía no anda. **No publiques `dev` a producción antes de tener el dominio**, o cambiá `PUBLIC_SITE_URL` en Pages.
2. **Aprobar las 10 notas del blog.** Están en `src/content/blog/` con `borrador: true`; para publicar una, sacale esa línea.
3. Decidir si el blog tiene su propio rediseño en el estilo A. Por ahora solo hereda lo general.
4. Confirmar el color de "Pymes" en el logo: azul, como dice el plan, o terracota, como en tu elección del 19/12.
5. Decidir sobre M3 a M8 de la revisión.
6. Mirar `dev` y, si te gusta, unirlo a `main`. No hice push ni deploy.

## 7. Cómo verificar y qué quedó sin verificar

```bash
pnpm lint && pnpm test && pnpm astro check
pnpm build && pnpm validate:build
E2E_LD_LIBRARY_PATH=$HOME/.cache/elegipyme-libs pnpm test:e2e e2e/oscuro.e2e.ts e2e/inicio.e2e.ts e2e/estilo-a.e2e.ts
node scripts/iconos.mjs   # vuelve a generar el favicon y los íconos
```

Resultados de la última corrida: build y `validate:build` OK (683 páginas, 200 fichas); lint sin errores; 76 archivos y 769 pruebas de Vitest pasan; astro check sin errores; e2e de inicio, oscuro y estilo A: 62 de 62. Capturas a 360 px: el logo de la ronda se ve bien en el encabezado claro, en el pie oscuro y en la vista de impresión del cartel.

**Sin verificar:**

- No corrí el e2e completo de todas las pantallas; solo inicio, oscuro y estilo A.
- El cartel y los stickers los miré solo en la vista de impresión del navegador, no en papel.
- Los logos externos de los socios (por la red de este entorno).
- El dominio nuevo: todavía no existe.
- El favicon en un navegador real con el tema oscuro del sistema.
