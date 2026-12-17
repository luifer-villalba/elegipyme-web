import type { APIRoute } from 'astro'
import { todosLosSocios } from '../lib/datos'
import { FECHA_BUILD } from '../lib/datos-abiertos/fecha-build'
import { textoLlms } from '../lib/datos-abiertos/llms'

// Las ciudades llegan con sus páginas (/ciudad/<ciudad>); hasta entonces, ninguna.
export const GET: APIRoute = async () =>
  new Response(textoLlms({ socios: await todosLosSocios(), ciudades: [], fecha: FECHA_BUILD }), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  })
