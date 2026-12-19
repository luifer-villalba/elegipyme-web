import type { APIRoute } from 'astro'
import { notasDelBlog } from '../lib/blog'
import { ciudadesConSocios } from '../lib/ciudades'
import { todosLosSocios } from '../lib/datos'
import { FECHA_BUILD } from '../lib/datos-abiertos/fecha-build'
import { textoLlms } from '../lib/datos-abiertos/llms'

export const GET: APIRoute = async () => {
  const socios = await todosLosSocios()
  const ciudades = ciudadesConSocios(socios).map(({ slug, nombre, cantidad }) => ({ slug, nombre, cantidad }))
  const { publicadas } = await notasDelBlog()
  return new Response(textoLlms({ socios, ciudades, fecha: FECHA_BUILD, notas: publicadas }), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  })
}
