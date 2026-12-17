import type { APIRoute } from 'astro'
import { GRATIS, SITE_NAME, SITE_URL } from '../../config'
import { todosLosSocios } from '../../lib/datos'
import { FECHA_BUILD } from '../../lib/datos-abiertos/fecha-build'
import { fechaIso, fichaPublica, LICENCIA } from '../../lib/datos-abiertos/ficha-publica'

/** Todas las fichas públicas, legibles por máquina. Las de muestra no entran. */
export const GET: APIRoute = async () => {
  const fichas = (await todosLosSocios()).filter((s) => !s.muestra).map(fichaPublica)
  const datos = {
    fuente: SITE_NAME,
    url: SITE_URL,
    licencia: LICENCIA.nombre,
    url_licencia: LICENCIA.url,
    gratis: GRATIS,
    actualizado: fechaIso(FECHA_BUILD),
    cantidad: fichas.length,
    fichas
  }
  return new Response(JSON.stringify(datos, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
  })
}
