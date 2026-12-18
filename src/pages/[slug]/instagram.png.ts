import type { APIRoute, GetStaticPaths } from 'astro'
import { todosLosSocios } from '../../lib/datos'
import type { Socio } from '../../lib/ficha/vista'
import { imagenKit } from '../../lib/portadas/kit'

export const getStaticPaths = (async () =>
  (await todosLosSocios()).map((socio) => ({
    params: { slug: socio.slug },
    props: { socio }
  }))) satisfies GetStaticPaths

export const GET: APIRoute = async ({ props }) =>
  new Response(new Uint8Array(await imagenKit((props as { socio: Socio }).socio, 'instagram')))
