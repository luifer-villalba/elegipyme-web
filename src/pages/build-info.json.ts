import type { APIRoute } from 'astro'
import { SHEET_CSV_URL } from '../config'
import { todosLosSocios } from '../lib/datos'

/**
 * Qué commit y cuándo se compiló el sitio: así se comprueba que el deploy
 * diario llegó (curl https://elegipyme.org/build-info.json).
 */
export const GET: APIRoute = async () => {
  const socios = await todosLosSocios()
  const info = {
    commit: process.env.CF_PAGES_COMMIT_SHA ?? process.env.GITHUB_SHA ?? 'local',
    rama: process.env.CF_PAGES_BRANCH ?? process.env.GITHUB_REF_NAME ?? 'local',
    fecha: new Date().toISOString(),
    socios: socios.length,
    fuente: SHEET_CSV_URL ? 'planilla' : 'ejemplo'
  }
  return new Response(JSON.stringify(info, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } })
}
