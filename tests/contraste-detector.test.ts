import { describe, expect, it } from 'vitest'
import { contrasteRgb, leerColor } from '../e2e/apoyo/contraste'
import { contraste, hexARgb } from '../src/lib/contraste'

// El detector del e2e lleva su propia copia de la fórmula (page.evaluate no importa módulos).
// Este test controla que la copia y src/lib/contraste.ts den lo mismo.
describe('detector de contraste del e2e', () => {
  const pares: [string, string][] = [
    ['#000000', '#FFFFFF'],
    ['#5B2EEA', '#FFFFFF'],
    ['#A48BFF', '#121022'],
    ['#8883A3', '#EEEDF5'],
    ['#2A2257', '#F2F0FA']
  ]

  for (const [a, b] of pares) {
    it(`${a} sobre ${b} da lo mismo que src/lib/contraste.ts`, () => {
      expect(contrasteRgb([...hexARgb(a)], [...hexARgb(b)])).toBeCloseTo(contraste(a, b), 10)
    })
  }

  it('lee los colores que devuelve getComputedStyle', () => {
    expect(leerColor('rgb(18, 16, 34)')).toEqual([18, 16, 34, 1])
    expect(leerColor('rgba(255, 255, 255, 0.8)')).toEqual([255, 255, 255, 0.8])
    expect(leerColor('rgb(255 255 255 / 80%)')).toEqual([255, 255, 255, 0.8])
    expect(leerColor('rgba(0, 0, 0, 0)')).toEqual([0, 0, 0, 0])
    expect(leerColor('transparent')).toEqual([0, 0, 0, 0])
    const mezcla = leerColor('color(srgb 0.5 0.25 1 / 0.3)')
    expect(mezcla).toEqual([127.5, 63.75, 255, 0.3])
    expect(leerColor('color(srgb 1 1 1)')).toEqual([255, 255, 255, 1])
    expect(leerColor('oklch(0.5 0.1 200)')).toBeNull()
  })
})
