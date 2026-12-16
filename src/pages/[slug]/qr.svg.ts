import type { APIRoute, GetStaticPaths } from 'astro'
import { qrSvg } from '../../lib/compartir'
import { todosLosSocios } from '../../lib/datos'

export const getStaticPaths = (async () =>
  (await todosLosSocios()).map((s) => ({ params: { slug: s.slug } }))) satisfies GetStaticPaths

export const GET: APIRoute = async ({ params }) =>
  new Response(await qrSvg(String(params.slug)), { headers: { 'Content-Type': 'image/svg+xml' } })
