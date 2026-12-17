import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/** Sigue los import relativos desde un archivo y devuelve todo lo que alcanza. */
function alcanzados(entrada: string): Set<string> {
  const vistos = new Set<string>()
  const pendientes = [resolve(entrada)]
  while (pendientes.length) {
    const archivo = pendientes.pop() as string
    if (vistos.has(archivo)) continue
    vistos.add(archivo)
    if (!archivo.endsWith('.ts')) continue
    const codigo = readFileSync(archivo, 'utf8')
    for (const [, ruta] of codigo.matchAll(/^(?:import|export)[^'"]*from '(\.[^']+)'/gm)) {
      const base = resolve(dirname(archivo), ruta)
      if (/\.\w+$/.test(base)) pendientes.push(base)
      else pendientes.push(existsSync(`${base}.ts`) ? `${base}.ts` : `${base}/index.ts`)
    }
  }
  return vistos
}

const functions = (readdirSync('functions', { recursive: true }) as string[])
  .filter((f) => f.endsWith('.ts'))
  .map((f) => `functions/${f}`)

describe('Function /api/solicitudes en un Worker', () => {
  it('no importa config.ts: lee process.env, que en un Worker no existe', () => {
    const archivos = [...alcanzados('functions/api/solicitudes.ts')]
    expect(archivos.length).toBeGreaterThan(5)
    expect(archivos.filter((a) => a.endsWith('/src/config.ts'))).toEqual([])
  })

  it.each(functions)('%s tampoco importa config.ts', (f) => {
    expect([...alcanzados(f)].filter((a) => a.endsWith('/src/config.ts'))).toEqual([])
  })
})
