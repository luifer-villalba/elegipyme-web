import type { APIRoute } from 'astro'
import { SITE_URL } from '../config'
import { notasDelBlog } from '../lib/blog'
import { loQueCompran } from '../lib/busqueda/cruce'
import { ciudadesConSocios } from '../lib/ciudades'
import { rubrosConSocios, todosLosSocios } from '../lib/datos'

export const GET: APIRoute = async () => {
  // Las fichas de muestra no se indexan.
  const socios = (await todosLosSocios()).filter((s) => !s.muestra)
  const ciudades = ciudadesConSocios(socios)
  // Solo notas publicadas: un borrador nunca entra, ni siquiera fuera de producción.
  const { publicadas } = await notasDelBlog()
  const rutas = [
    '/',
    '/rubro',
    '/sumate',
    '/prensa',
    '/que-es',
    ...rubrosConSocios(socios).map((r) => `/rubro/${r.slug}`),
    ...(ciudades.length > 0 ? ['/ciudad'] : []),
    ...(loQueCompran(socios).length > 0 ? ['/compran'] : []),
    ...ciudades.flatMap((c) => [`/ciudad/${c.slug}`, ...c.rubros.map((r) => `/ciudad/${c.slug}/${r.slug}`)]),
    ...socios.map((s) => `/${s.slug}`),
    ...(publicadas.length > 0 ? ['/blog', ...publicadas.map((n) => `/blog/${n.id}`)] : [])
  ]
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rutas
    .map((r) => `  <url><loc>${new URL(r, SITE_URL).href.replace(/\/$/, r === '/' ? '/' : '')}</loc></url>`)
    .join('\n')}\n</urlset>\n`
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
