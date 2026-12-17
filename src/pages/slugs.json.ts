import type { APIRoute } from 'astro'
import { todosLosSocios } from '../lib/datos'

/**
 * Los slugs publicados en este deploy. El build siguiente los compara con los
 * suyos (scripts/redirecciones.mjs): un QR impreso no se puede romper.
 * Las fichas de muestra no cuentan: no se publican ni se imprimen.
 */
export const GET: APIRoute = async () =>
  new Response(
    JSON.stringify((await todosLosSocios()).filter((s) => !s.muestra).map((s) => ({ slug: s.slug, nombre: s.nombre }))),
    {
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    }
  )
