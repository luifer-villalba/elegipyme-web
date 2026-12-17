import type { APIRoute } from 'astro'
import { ciudadesConSocios } from '../lib/ciudades'
import { todosLosSocios } from '../lib/datos'
import { FECHA_BUILD } from '../lib/datos-abiertos/fecha-build'
import { textoLlms } from '../lib/datos-abiertos/llms'

export const GET: APIRoute = async () => {
  const socios = await todosLosSocios()
  const ciudades = ciudadesConSocios(socios).map(({ slug, nombre, cantidad }) => ({ slug, nombre, cantidad }))
  return new Response(textoLlms({ socios, ciudades, fecha: FECHA_BUILD }), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  })
}
