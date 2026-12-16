import type { APIRoute } from 'astro'
import { aDocumento } from '../lib/busqueda/documento'
import { todosLosSocios } from '../lib/datos'

/** Índice del buscador: lo baja la isla de /buscar recién cuando hace falta. */
export const GET: APIRoute = async () =>
  new Response(JSON.stringify((await todosLosSocios()).map(aDocumento)), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
  })
