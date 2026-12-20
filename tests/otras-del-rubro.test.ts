import { describe, expect, it } from 'vitest'
import { otrasDelRubro } from '../src/lib/otras'

const s = (slug: string, rubro: string, ciudad?: string, muestra = false) => ({
  slug,
  nombre: slug,
  rubro,
  ciudad,
  muestra
})

describe('otras pymes del rubro', () => {
  const socios = [
    s('ana', 'ropa', 'Luque'),
    s('beto', 'ropa', 'Asunción'),
    s('caro', 'ropa', 'Luque'),
    s('dani', 'alimentos', 'Luque'),
    s('eva', 'ropa', 'Asunción'),
    s('fede', 'ropa', 'Encarnación'),
    s('muestra', 'ropa', 'Luque', true)
  ]

  it('trae solo el mismo rubro, sin la propia ni las de muestra', () => {
    const otras = otrasDelRubro(socios[0], socios, 10).map((x) => x.slug)
    expect(otras).not.toContain('ana')
    expect(otras).not.toContain('dani')
    expect(otras).not.toContain('muestra')
  })

  it('pone primero las de la misma ciudad y después el resto, por nombre', () => {
    expect(otrasDelRubro(socios[0], socios, 10).map((x) => x.slug)).toEqual(['caro', 'beto', 'eva', 'fede'])
  })

  it('por defecto da hasta 4 (la fila de la ficha estilo A)', () => {
    const muchos = ['a', 'b', 'c', 'd', 'e', 'f'].map((n) => s(n, 'ropa', 'Luque'))
    expect(otrasDelRubro(muchos[0], muchos)).toHaveLength(4)
  })

  it('corta en la cantidad pedida', () => {
    expect(otrasDelRubro(socios[0], socios, 2)).toHaveLength(2)
  })

  it('en una ficha de muestra sí puede mostrar otras de muestra', () => {
    const m = socios[6]
    expect(otrasDelRubro(m, [...socios, s('muestra2', 'ropa', 'Luque', true)], 10).map((x) => x.slug)).toContain(
      'muestra2'
    )
  })

  it('sin otras del rubro devuelve una lista vacía', () => {
    expect(otrasDelRubro(socios[3], socios)).toEqual([])
  })
})
