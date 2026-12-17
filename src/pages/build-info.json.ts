import type { APIRoute } from 'astro'
import { todosLosSocios } from '../lib/datos'
import { EN_PRODUCCION } from '../config'
import { cargarFichas } from '../lib/ficha/cargar'

/**
 * Qué commit y cuándo se compiló el sitio: así se comprueba que el deploy
 * diario llegó (curl https://elegipyme.org/build-info.json).
 */
export const GET: APIRoute = async () => {
  const socios = await todosLosSocios()
  const { fuente } = await cargarFichas()
  const info = {
    commit: process.env.CF_PAGES_COMMIT_SHA ?? process.env.GITHUB_SHA ?? 'local',
    rama: process.env.CF_PAGES_BRANCH ?? process.env.GITHUB_REF_NAME ?? 'local',
    fecha: new Date().toISOString(),
    socios: socios.filter((s) => !s.muestra).length,
    fuente,
    // validate:build frena si un build de producción trae fichas de muestra.
    produccion: EN_PRODUCCION,
    muestras: socios.filter((s) => s.muestra).length
  }
  return new Response(JSON.stringify(info, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } })
}
