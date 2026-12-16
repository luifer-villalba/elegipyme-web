import type { APIRoute, GetStaticPaths } from 'astro'
import { todosLosSocios } from '../../lib/datos'
import { archivoPortada, rutaPortada, type TipoPortada } from '../../lib/portadas/portadas'
import type { Socio } from '../../lib/ficha/vista'

export const getStaticPaths = (async () => {
  const socios = await todosLosSocios()
  const rutas = []
  for (const socio of socios) {
    for (const tipo of ['og', 'ficha'] as TipoPortada[]) {
      const archivo = (await rutaPortada(socio, tipo)).replace('/portadas/', '')
      rutas.push({ params: { archivo }, props: { socio, tipo } })
    }
  }
  return rutas
}) satisfies GetStaticPaths

export const GET: APIRoute = async ({ props }) => {
  const { socio, tipo } = props as { socio: Socio; tipo: TipoPortada }
  const buffer = await archivoPortada(socio, tipo)
  return new Response(new Uint8Array(buffer))
}
