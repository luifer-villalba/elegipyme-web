import { execFileSync } from 'node:child_process'
import { ESTADO } from './constantes.mjs'

/** Consulta la D1 local de las pruebas (la misma que usa `wrangler pages dev`). */
export function consultar<T = Record<string, unknown>>(sql: string): T[] {
  const salida = execFileSync(
    'pnpm',
    ['exec', 'wrangler', 'd1', 'execute', 'DB', '--local', '--persist-to', ESTADO, '--json', '--command', sql],
    { encoding: 'utf8' }
  )
  const json = JSON.parse(salida.slice(salida.search(/^\[/m))) as { results: T[] }[]
  return json[0]?.results ?? []
}
