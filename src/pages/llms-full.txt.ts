import type { APIRoute } from 'astro'
import { todosLosSocios } from '../lib/datos'
import { FECHA_BUILD } from '../lib/datos-abiertos/fecha-build'
import { textoLlmsCompleto } from '../lib/datos-abiertos/llms'

export const GET: APIRoute = async () =>
  new Response(textoLlmsCompleto(await todosLosSocios(), FECHA_BUILD), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  })
