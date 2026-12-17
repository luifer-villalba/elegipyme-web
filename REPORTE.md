# Reporte del modo nocturno: la ficha genial (fase 2 adelantada)

Fecha: 16/12/2026. Rama: `ficha-genial` (sale de `alta-de-pymes`). Plan: `docs/superpowers/plans/2026-12-16-fase-2-ficha-genial.md`. No se hizo push, merge ni deploy.

## 1. Resumen en 3 líneas

- La ficha nueva quedó completa. Arriba van el logo, la frase y las marcas, con "Escribile por WhatsApp" a la vista. Después vienen las secciones: Ahora mismo (abierto o cerrado y hasta dónde llega), Armá tu pedido (te arma el mensaje de WhatsApp), Qué ofrece, Trabajos, Pyme a pyme, Cómo comprar, Horarios y dónde, y Confianza. El inicio y las tarjetas también se renovaron.
- Para mostrarla hay 4 fichas de muestra inventadas: Doña Rosa, Benítez, San Roque y Mburucuyá. Nunca salen en producción y hay tres controles que lo frenan.
- La revisión fue tarea por tarea y después sobre toda la rama, con una tanda final de arreglos. Pasan 213 pruebas, la cadena completa está verde y la compilación de producción tiene 0 páginas de muestra.

## 2. Qué se hizo, por paso

| Paso | Commits |
|---|---|
| Plan | e011839 |
| T1–T2: el esquema acepta imágenes locales de muestra (el formulario no) y la vista lleva la ficha entera | deb091a, 2e79750, f15667d |
| T3a: las 4 fichas de muestra y sus 18 imágenes SVG | a59b262 |
| T3b: carga fuera de producción, aviso "Ficha de muestra", noindex y fuera del sitemap | 75fbbd3 |
| T3b: candados de producción (validate:build y borrado de `dist/muestra*`) | 3ba5244 |
| T4: abierto ahora, cobertura, mensaje del pedido y ciudades | 9838aa3 |
| T5: cabecera, marcas y barra de WhatsApp | c0fd28c |
| T6: Ahora mismo y Armá tu pedido (islas chicas) | 59a752b |
| T7: Qué ofrece, Trabajos y Pyme a pyme | ef79206 |
| T8: Cómo comprar, Horarios y dónde y Confianza, más arreglo de revisión | 006afd3, a796852 |
| T9: tarjeta con logo y frase, inicio "pyme a pyme" | d9d3aa4 |
| T10: JSON-LD ampliado (horarios, pagos, zona, año, logo), control de secciones vacías, D-014, ROADMAP y CLAUDE.md | d9ced0a |
| Arreglos de la revisión final | d1ae770, cfc828b |

## 3. Decisiones tomadas y por qué (con el costo si me equivoqué)

1. Tomé el `/modo-nocturno` como aprobación del plan. Si no lo era, se descarta la rama `ficha-genial` y `alta-de-pymes` queda intacta.
2. La sección "Ahora mismo" muestra el horario de hoy aunque no haya JS, para que nunca quede vacía. El costo es una línea.
3. Las tareas 1 y 2 fueron en un solo despacho, y la 3 se partió en 3a y 3b. El costo, un despacho más.
4. **Implementadores en opus.** `~/.claude/settings.json` tiene `autoCompactWindow: 100000` para todo menos opus, y los subagentes sonnet morían compactando. No toqué tu configuración. Si querés que sonnet rinda con tareas así, subí ese número. Los revisores de diffs grandes también fueron opus o leyeron por partes.
5. Las imágenes de muestra usan solo los 3 colores de `colores.ts`. Si querés más color, son 18 SVG chicos para rehacer.
6. Doña Rosa tiene 4 fotos y no 6 como la maqueta. Agregar 2 es fácil.
7. **El esquema sigue rechazando horarios que cruzan la medianoche** (por ejemplo 18:00–02:00). El cálculo de "abierto ahora" ya los soporta, pero cambiar el contrato del formulario te toca a vos. Hasta entonces, un bar nocturno no puede cargar su horario.
8. **El sello sigue diciendo "Socio Asomipymes"**, no "Socia de Asomipymes" como en la maqueta. No cambié texto de marca sin vos; es una sola cadena.
9. "Ahora mismo" lleva un resumen corto y "Horarios y dónde" la tabla completa, así que el horario se repite en parte. Si molesta, se saca el resumen.
10. "Pyme a pyme" no aparece si el negocio vende solo a consumidores y no tiene otro dato para empresas.
11. "Lo que busca" es una lista simple, sin casillas ni botón "Ofrecéselo por WhatsApp". Si después lo querés, es una isla chica.
12. Un hallazgo de revisión de T8 ("se perdió la ciudad y el barrio") resultó falso: la cabecera los muestra. Lo verifiqué con grep.
13. "Abierto ahora" calcula la hora con UTC−3 fijo, porque Paraguay tiene UTC−3 permanente desde octubre de 2024. Si volviera el horario de verano, se cambia una constante.
14. Benítez tenía una pregunta frecuente que decía "Tu RUC…" y `validate:build` frena la palabra "RUC". La cambié por "Los datos de tu empresa…".

Las decisiones del dueño quedaron en `docs/decisiones.md` como D-014.

## 4. Hallazgos del código existente

- **Ninguna de las 200 fichas reales tiene horarios, cobertura ni precios.** Las secciones nuevas solo se lucen en las fichas de muestra; en las reales aparecen la cabecera, Qué ofrece y el contacto. Se van a llenar cuando entre el formulario (fase 1).
- Las 200 fichas de ejemplo son todas socias, así que el sello aparece en todas las tarjetas. Con altas abiertas a cualquier pyme eso cambia solo.
- Antes, el JSON-LD publicaba el logo con una ruta local. Ahora solo va si es https.

## 5. Qué falló y cómo quedó

- Varios subagentes sonnet murieron por autocompactación (punto 3.4). Se resolvió cambiando de modelo y no se perdió trabajo.
- **La revisión final encontró 2 problemas importantes. Los dos están arreglados y re-revisados:**
  - el buscador había dejado de mostrar dónde aparece lo buscado en casi todas las tarjetas;
  - una ficha con solo teléfono fijo perdía "Llamar", "Guardar contacto" y el teléfono para Google.
- Antes de eso, T3b tenía un control de producción débil (arreglado en 3ba5244) y T8 no tenía la prueba del día de hoy (arreglado en a796852).

## 6. Pendientes y decisiones que esperan al usuario

1. **Qué hacer con las ramas** `alta-de-pymes` (fase 0) y `ficha-genial` (encima de la anterior): juntarlas en main localmente, abrir PR o dejarlas.
2. **Crear D1 en Cloudflare.** wrangler no está autenticado. Corré `! cd /home/villa/projects/elegipyme-web && export PATH=$HOME/.nvm/versions/node/v22.24.0/bin:$PATH && pnpm exec wrangler login` y seguí `docs/cloudflare-alta.md`.
3. Decidir el texto del sello ("Socio" o "Socia") y si se aceptan horarios que cruzan la medianoche.
4. Si `autoCompactWindow` sigue en 100 000 en tu configuración global es decisión tuya (punto 3.4).
5. **Detalles menores anotados, que pueden esperar:**
   - "abre el miércoles" es ambiguo cuando hoy es miércoles y abre recién la semana que viene;
   - hay dos "Cómo llegar" que llevan a lugares distintos;
   - sin JS, las casillas del pedido no hacen nada;
   - la ciudad de la propia pyme no cuenta como cobertura;
   - el cartel, el QR y la vCard de muestra no tienen marca, aunque igual nunca salen en producción;
   - conviene revisar que los teléfonos de muestra no sean de alguien real;
   - el script de las islas se carga en todas las fichas;
   - faltan pruebas de las islas contra un DOM real y del logo http omitido;
   - la regla de secciones vacías deja pasar una sección oculta (`hidden`) vacía.
6. Lo que sigue en el ROADMAP: la fase 1 (formulario de alta con Turnstile, panel de aprobación y aviso).

## 7. Cómo verificar y qué quedó sin verificar

```bash
cd /home/villa/projects/elegipyme-web && git checkout ficha-genial
export PATH=$HOME/.nvm/versions/node/v22.24.0/bin:$HOME/.local/bin:$PATH
pnpm lint && pnpm lint:tokens && pnpm check && pnpm test && pnpm build && pnpm validate:build
# Resultado: 213 pruebas; validate:build OK con 431 páginas, 200 fichas y 4 de muestra
CF_PAGES=1 CF_PAGES_BRANCH=main PERMITIR_EJEMPLO=1 pnpm build && CF_PAGES=1 CF_PAGES_BRANCH=main PERMITIR_EJEMPLO=1 pnpm validate:build
# Resultado: 423 páginas y 0 de muestra (así queda producción)
pnpm build && pnpm exec astro preview --port 4329
# Abrí http://localhost:4329/muestra-panificados-dona-rosa, /muestra-estudio-contable-benitez,
# /muestra-metalurgica-san-roque y /muestra-confecciones-mburucuya
```

Capturas a 360 y 1366 px de las fichas, el inicio, la búsqueda y un rubro: no hay desbordes, ni texto de menos de 12 px, ni botones de menos de 44 px.

**Sin verificar:**
- nada se probó contra D1 real (no existe todavía);
- no se probó en un celular físico ni con lector de pantalla;
- el comportamiento con un navegador de zona horaria desactualizada está cubierto por diseño, no reproducido;
- la regla nueva de `validate-build` para `muestra-` se probó a mano, sin prueba automática.
