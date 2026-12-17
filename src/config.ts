/**
 * Configuración del sitio en un solo lugar.
 *
 * Las variables de entorno se leen acá una vez, se normalizan y se validan
 * durante el build: un string vacío cuenta como ausente y una URL mal escrita
 * frena el build en vez de llegar a producción.
 *
 * Solo se importa desde el frontmatter de .astro y desde src/lib (build). Las
 * islas reciben lo que necesitan por atributos data-*.
 */

function leer(valor: string | undefined): string | undefined {
  const limpio = valor?.trim()
  return limpio ? limpio : undefined
}

function url(nombre: string, valor: string | undefined): string | undefined {
  const v = leer(valor)
  if (!v) return undefined
  if (!/^https:\/\/[^\s]+$/.test(v)) {
    throw new Error(`${nombre} tiene que ser una URL https completa, sin espacios. Llegó: "${v}"`)
  }
  return v
}

const env = { ...process.env, ...import.meta.env } as Record<string, string | undefined>

export const SITE_URL = (url('PUBLIC_SITE_URL', env.PUBLIC_SITE_URL) ?? 'https://elegipyme.org').replace(/\/+$/, '')
/** El dominio tal como se muestra en el link corto: elegipyme.org/slug */
export const SITE_HOST = SITE_URL.replace(/^https:\/\//, '')
export const SITE_NAME = 'Elegí Pyme'
export const SITE_DESCRIPTION =
  'Escribí qué necesitás y encontrá la pyme socia de Asomipymes que lo tiene. Le escribís directo por WhatsApp, sin intermediarios.'

export const PEDIDO_FORM_URL = url('PEDIDO_FORM_URL', env.PEDIDO_FORM_URL)
export const SIGNUP_FORM_URL = url('SIGNUP_FORM_URL', env.SIGNUP_FORM_URL)
export const CF_ANALYTICS_TOKEN = leer(env.PUBLIC_CF_ANALYTICS_TOKEN)
/** Clave pública (site key) de Turnstile. Con ella, /sumate lleva al formulario propio. */
export const TURNSTILE_SITE_KEY = leer(env.PUBLIC_TURNSTILE_SITE_KEY)
/** WhatsApp de ayuda del formulario (595…). Sin él, no se ofrece el botón de ayuda. */
export const WHATSAPP_AYUDA = leer(env.PUBLIC_WHATSAPP_AYUDA)

/**
 * D1: las tres o ninguna (sin ninguna, el build usa las fichas de ejemplo).
 * El token es de solo lectura y nunca llega al navegador: solo lo usa el build.
 */
export const CF_ACCOUNT_ID = leer(env.CF_ACCOUNT_ID)
export const D1_DATABASE_ID = leer(env.D1_DATABASE_ID)
export const D1_TOKEN_LECTURA = leer(env.D1_TOKEN_LECTURA)
/**
 * Build de producción en Cloudflare Pages (rama main). Ahí, sin D1, el build
 * falla en vez de publicar las fichas de ejemplo, salvo PERMITIR_EJEMPLO=1.
 */
export const EN_PRODUCCION = env.CF_PAGES === '1' && env.CF_PAGES_BRANCH === 'main'
export const PERMITIR_EJEMPLO = leer(env.PERMITIR_EJEMPLO) === '1'

/** La promesa de D-015 (docs/claims.md): la misma frase en el sitio y en los datos abiertos. */
export const GRATIS = 'Gratis para siempre, para cualquier pyme'

export { MENSAJE_WHATSAPP } from './lib/mensaje'

/** Chips de "Lo más buscado" en el inicio. Cada uno lleva a /buscar?q=… */
export const LO_MAS_BUSCADO = ['Panadería', 'Ropa', 'Imprenta', 'Abogado', 'Contador', 'Muebles', 'Fumigación', 'Joyas']

/** Los 6 rubros del bloque "Buscá por rubro" del inicio (slugs de src/data/rubros.ts). */
export const RUBROS_INICIO = ['alimentos', 'gastronomia', 'ropa', 'construccion', 'belleza', 'automotor']

/** Cuántos socios muestra "Conocé a nuestros socios" y cuánto pesa una ficha completa al sortear. */
export const SOCIOS_AL_AZAR = 4
export const PESO_FICHA_COMPLETA = 3

/**
 * Slugs que no puede usar un socio porque chocan con rutas del sitio. Si un
 * nombre genera uno de estos, el build falla y hay que fijar otro en la
 * columna Slug.
 */
export const SLUGS_RESERVADOS = [
  'buscar',
  'rubro',
  'rubros',
  'sumate',
  'pedido',
  'pedidos',
  'api',
  'portadas',
  'qr',
  'build-info',
  'indice-busqueda',
  'socios-azar',
  'slugs',
  'sitemap',
  'robots',
  'favicon',
  'fonts',
  'cartel',
  'contacto',
  'admin',
  'ciudad',
  'datos',
  'llms',
  '404',
  '_astro'
]
