import { describe, expect, it } from 'vitest'
import fichas from '../src/data/fichas-ejemplo.json'
import sinonimos from '../src/data/sinonimos.json'
import { aDocumento } from '../src/lib/busqueda/documento'
import { crearMotor } from '../src/lib/busqueda/motor'
import { MAX_SUGERENCIAS, sugerenciasDe } from '../src/lib/busqueda/sugerencias'
import type { FichaGuardada } from '../src/lib/ficha/esquema'
import { aVista } from '../src/lib/ficha/vista'

const socios = (fichas as FichaGuardada[]).map((f) => aVista(f, 2026))
const motor = crearMotor(socios.map(aDocumento), sinonimos)

describe('sugerenciasDe', () => {
  it('"joyas" sugiere Ronmariel Joyas con su slug', () => {
    const s = sugerenciasDe(motor, 'joyas')
    const ron = s.find((x) => x.nombre === 'Ronmariel Joyas')
    expect(ron).toBeDefined()
    expect(ron?.slug).toBe(motor.documento(motor.buscar('joyas').resultados[0].id)?.id)
  })

  it('acepta pedazos de la última palabra: "joy" sugiere Ronmariel Joyas', () => {
    expect(motor.buscar('joy').resultados).toHaveLength(0)
    expect(sugerenciasDe(motor, 'joy').map((x) => x.nombre)).toContain('Ronmariel Joyas')
  })

  it('primero van los resultados de la palabra completa', () => {
    const exactos = motor
      .buscar('pan')
      .resultados.slice(0, 3)
      .map((h) => h.id)
    expect(
      sugerenciasDe(motor, 'pan')
        .slice(0, 3)
        .map((x) => x.slug)
    ).toEqual(exactos)
  })

  it('no repite pymes', () => {
    const s = sugerenciasDe(motor, 'ro').map((x) => x.slug)
    expect(new Set(s).size).toBe(s.length)
  })

  it('con menos de 2 letras no sugiere nada', () => {
    expect(sugerenciasDe(motor, '')).toEqual([])
    expect(sugerenciasDe(motor, ' j ')).toEqual([])
  })

  it(`muestra como mucho ${MAX_SUGERENCIAS}`, () => {
    expect(motor.buscar('ropa').resultados.length).toBeGreaterThan(MAX_SUGERENCIAS)
    expect(sugerenciasDe(motor, 'ropa')).toHaveLength(MAX_SUGERENCIAS)
  })

  it('el detalle no tiene partes vacías', () => {
    for (const s of sugerenciasDe(motor, 'pan')) {
      expect(s.detalle).not.toMatch(/^ · | · $|^·|·$/)
      expect(s.detalle).not.toContain('undefined')
    }
  })
})
