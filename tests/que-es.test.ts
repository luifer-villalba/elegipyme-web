import { describe, expect, it } from 'vitest'
import { HECHOS, PREGUNTAS } from '../src/data/que-es'
import { SLUGS_RESERVADOS } from '../src/data/slugs-reservados'

const PROHIBIDAS =
  /soluciones|calidad|innovaci[oó]n|pasi[oó]n|a tu medida|l[ií]deres|comprometidos|verificado|garantizado|confiable|recomendado|lo más buscado/i
const RELLENO = /—|Sin datos|Próximamente|No disponible|undefined|null/

describe('qué es Elegí Pyme', () => {
  it('las preguntas tienen ids únicos', () => {
    const ids = PREGUNTAS.map((p) => p.id)
    expect(PREGUNTAS.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('ningún texto vacío, sin palabras prohibidas ni relleno', () => {
    const textos = [...HECHOS, ...PREGUNTAS.flatMap((p) => [p.id, p.emoji, p.pregunta, p.respuesta])]
    for (const t of textos) {
      expect(t.trim()).not.toBe('')
      expect(t).not.toMatch(PROHIBIDAS)
      expect(t).not.toMatch(RELLENO)
    }
  })

  it('/que-es es un slug reservado', () => {
    expect(SLUGS_RESERVADOS).toContain('que-es')
  })
})
