import { describe, expect, it } from 'vitest'
import { elegir } from '../src/islands/socios-azar'

describe('socios al azar', () => {
  const lista = Array.from({ length: 10 }, (_, i) => ({ id: i, p: i < 2 ? 3 : 1 }))

  it('elige la cantidad pedida sin repetir', () => {
    for (let n = 0; n < 50; n++) {
      const elegidos = elegir(lista, 4)
      expect(elegidos).toHaveLength(4)
      expect(new Set(elegidos.map((x) => x.id)).size).toBe(4)
    }
  })

  it('si hay menos socios que lugares, devuelve todos', () => {
    expect(elegir(lista.slice(0, 2), 4)).toHaveLength(2)
  })

  it('las fichas completas salen más seguido', () => {
    const veces = new Map<number, number>()
    let semilla = 1
    const azar = () => {
      semilla = (semilla * 16807) % 2147483647
      return semilla / 2147483647
    }
    for (let n = 0; n < 4000; n++) {
      const [primero] = elegir(lista, 1, azar)
      veces.set(primero.id, (veces.get(primero.id) ?? 0) + 1)
    }
    expect(veces.get(0) ?? 0).toBeGreaterThan((veces.get(5) ?? 0) * 2)
  })
})
