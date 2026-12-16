import type { APIRoute, GetStaticPaths } from 'astro'
import { qrPng } from '../../lib/compartir'
import { todosLosSocios } from '../../lib/datos'

export const getStaticPaths = (async () =>
  (await todosLosSocios()).map((s) => ({ params: { slug: s.slug } }))) satisfies GetStaticPaths

export const GET: APIRoute = async ({ params }) => new Response(new Uint8Array(await qrPng(String(params.slug))))
