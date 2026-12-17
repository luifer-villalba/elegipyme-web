import type { APIRoute, GetStaticPaths } from 'astro'
import { todosLosSocios } from '../lib/datos'
import { FECHA_BUILD } from '../lib/datos-abiertos/fecha-build'
import { fichaEnMarkdown, fichaPublica } from '../lib/datos-abiertos/ficha-publica'
import type { Socio } from '../lib/ficha/vista'

/** /<slug>.md: cada ficha en texto. Las de muestra no tienen. */
export const getStaticPaths = (async () =>
  (await todosLosSocios())
    .filter((s) => !s.muestra)
    .map((socio) => ({ params: { slug: socio.slug }, props: { socio } }))) satisfies GetStaticPaths

export const GET: APIRoute = ({ props }) =>
  new Response(fichaEnMarkdown(fichaPublica((props as { socio: Socio }).socio), FECHA_BUILD), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' }
  })
