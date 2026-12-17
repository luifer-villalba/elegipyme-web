# SEO y agentes IA: que nos encuentren y nos lean

Fecha: 2026-12-17 · Decisiones: D-015, D-016 · Tickets: EP-090…EP-096

## Para qué

Que Elegí Pyme sea **el** directorio de pymes paraguayas que quieren mostrar lo que hacen, que se sepa que es **gratis para siempre, para cualquier pyme**, y que los agentes IA (ChatGPT, Claude, Perplexity, Gemini) puedan leer y citar el directorio entero sin esfuerzo.

**Éxito:** si alguien le pregunta a una IA "¿quién hace pan de horno de barro en Luque?", la respuesta cita una ficha de Elegí Pyme con su link. Medible: descargas de `llms.txt` y `fichas.json`, y tráfico desde buscadores e IA.

## Alcance

Opción 1 del dueño ("que nos lean"): todo **estático, generado en el build**, gratis y sin servidor. Cada aprobación de ficha reconstruye el sitio, así que los archivos siempre coinciden con lo publicado.

Fuera de esta etapa: servidor MCP público (opción 2), carga de fichas o pedidos por agentes (opción 3), traducciones.

## Qué se publica

| Archivo / página | Qué es |
|---|---|
| `/llms.txt` | Puerta de entrada para IA (formato llmstxt.org): qué es Elegí Pyme, "gratis para siempre, para cualquier pyme", licencia, cómo citar, links a rubros, ciudades y datos. Corto. |
| `/llms-full.txt` | Todo el directorio en texto plano, ficha por ficha (nombre, rubro, ciudad, qué ofrece, horarios, link). Una IA lo entiende en una sola lectura. |
| `/datos/fichas.json` | Todas las fichas públicas, legible por máquina, con cabecera de licencia, fuente y fecha. |
| `/<slug>.md` | Cada ficha en texto. La página HTML lo enlaza con `<link rel="alternate" type="text/markdown">`. |
| `/ciudad/<ciudad>` y `/ciudad/<ciudad>/<rubro>` | Páginas por ciudad y por rubro en ciudad ("Panaderías en Luque"). **Solo con 3 o más pymes**; con menos no se generan (páginas flacas). Entran al sitemap. |
| "Gratis para siempre" | En el inicio, `/sumate` y el pie; en el JSON-LD del sitio (`Organization`/`WebSite`). Antes se suma a `docs/claims.md`. |
| `robots.txt` | Sigue abierto a todos; nombra y permite GPTBot, ClaudeBot, PerplexityBot, Google-Extended, CCBot; apunta a `llms.txt` y al sitemap. |

## Datos de cada ficha

Públicos (solo si la ficha los tiene; un campo sin dato **no aparece**, nunca vacío ni `null`): nombre, slug y link de la ficha, rubro y rubros secundarios, ciudad y barrio, frase, descripción, productos y servicios, "lo más pedido", precios "desde", horarios (incluye los que cruzan la medianoche), zona de cobertura, formas de pago, año de fundación, marcas (socio, verificada), WhatsApp, web, redes, fecha de publicación.

El **WhatsApp va**: ya es público en la ficha y es lo que deja a una IA decir "escribile acá".

**Nunca**: RUC, cédula, razón social, email ni nada de `src/lib/ficha/campos-privados.json`. Las fichas de muestra (D-014) nunca salen en producción.

## Cómo citar

Cada archivo abre con: `Fuente: Elegí Pyme (elegipyme.org) · Licencia CC BY 4.0 · Gratis para siempre, para cualquier pyme · Actualizado: <fecha del build>`. `fichas.json` lo lleva como campos (`fuente`, `licencia`, `url_licencia`, `actualizado`).

## Arquitectura

Endpoints estáticos de Astro (`src/pages/*.ts`, como `sitemap.xml.ts`) que leen las fichas desde la misma fuente que las páginas (`src/lib/ficha/vista.ts` / `cargar.ts`). Un módulo único arma la versión pública de una ficha para datos (`src/lib/datos-abiertos/`), y de ahí salen el JSON, el `.md` y `llms-full.txt`, para que los tres digan lo mismo. Las páginas de ciudad reusan `TarjetaSocio`, `Encabezado` y `Migas`.

Nombres de ciudad a slug con la misma función de slugs del sitio; una ciudad cuyo slug choca con uno reservado o de ficha rompe el build (como hoy).

## Controles automáticos

- `fichas.json` valida contra el esquema público de la ficha.
- `validate:build` revisa también `.json`, `.md` y `.txt` nuevos: ninguna clave privada, ninguna ficha de muestra en producción, ningún `null`/"undefined"/vacío.
- Cada `/<slug>.md` tiene su ficha HTML y viceversa.
- Ninguna página de ciudad o ciudad+rubro con menos de 3 pymes.
- `llms.txt` y `llms-full.txt` solo enlazan a páginas que existen.
- JSON-LD del sitio con la afirmación de gratuidad solo si está en `docs/claims.md`.

## Medición

La analítica cuenta descargas de `llms.txt`, `llms-full.txt` y `fichas.json` (solo la ruta; sin datos de quién), dentro de la regla "analítica sin datos personales".

## Riesgos

- **Choque abierto** (decide el dueño): `docs/claims.md` dice no usar "verificado" y D-011 crea la marca "Verificada". En los datos va como campo booleano `verificada` solo si la marca sigue.
- Páginas de ciudad con nombres escritos distinto ("Asuncion"/"Asunción"): se normaliza al armar el slug; si quedan dos, gana la más usada.
