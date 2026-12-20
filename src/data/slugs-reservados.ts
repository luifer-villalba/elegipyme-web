// Aparte de config.ts para que las Functions (panel) lo importen sin leer variables de entorno.
/**
 * Slugs que no puede usar un socio porque chocan con rutas del sitio. Si un
 * nombre genera uno de estos, el build falla y hay que fijar otro en la
 * columna Slug.
 */
export const SLUGS_RESERVADOS = [
  'blog',
  'buscar',
  'compran',
  'prensa',
  'que-es',
  'rubro',
  'rubros',
  'sumate',
  'pedido',
  'pedidos',
  'pedir-cambio',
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
  // Rutas que ya tienen dueño en el dominio: /muestra/ (imágenes de muestra) y /cdn-cgi/ (Cloudflare).
  'muestra',
  'cdn-cgi',
  'index',
  'ciudad',
  'datos',
  'llms',
  '404',
  '_astro'
]
