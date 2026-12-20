import { describe, expect, it } from 'vitest'
import { slugDeLaUrl } from '../src/islands/pedido-cambio'

describe('slugDeLaUrl', () => {
  it('lee el slug de ?ficha=', () => {
    expect(slugDeLaUrl('?ficha=panaderia-dona-rosa')).toBe('panaderia-dona-rosa')
  })

  it('pasa a minúscula y saca los espacios de los costados', () => {
    expect(slugDeLaUrl('?ficha=%20Panaderia-Dona-Rosa%20')).toBe('panaderia-dona-rosa')
  })

  it('sin slug, vacío o con algo que no es un slug da undefined', () => {
    for (const busqueda of [
      '',
      '?ficha=',
      '?otra=x',
      '?ficha=%3Cscript%3E',
      '?ficha=a%20b',
      `?ficha=${'a'.repeat(121)}`
    ])
      expect(slugDeLaUrl(busqueda)).toBeUndefined()
  })
})
