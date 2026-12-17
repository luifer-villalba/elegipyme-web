import type { APIRoute, GetStaticPaths } from 'astro'
import { vcard } from '../../lib/compartir'
import { todosLosSocios } from '../../lib/datos'
import type { Socio } from '../../lib/ficha/vista'

export const getStaticPaths = (async () =>
  (await todosLosSocios()).map((socio) => ({
    params: { slug: socio.slug },
    props: { socio }
  }))) satisfies GetStaticPaths

export const GET: APIRoute = ({ props }) => new Response(vcard((props as { socio: Socio }).socio))
