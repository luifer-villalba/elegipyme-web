import { describe, expect, it } from 'vitest'
import { contenidoTarjeta } from '../src/lib/tarjeta'
import type { Cobertura } from '../src/lib/ficha/esquema'

const HORARIOS = { lu: [{ abre: '08:00', cierra: '18:00' }] }
const base = { rubroNombre: 'Alimentos y bebidas', servicios: [], ficha: {} }

describe('contenidoTarjeta', () => {
  it('sin frase si repite el rubro; sin descripción si repite la frase', () => {
    expect(contenidoTarjeta({ ...base, especialidad: 'alimentos y BEBIDAS' }).frase).toBeUndefined()
    const c = contenidoTarjeta({ ...base, especialidad: 'Pan casero', descripcion: 'pan casero' })
    expect(c.frase).toBe('Pan casero')
    expect(c.descripcion).toBeUndefined()
  })

  it('hasta 3 productos y cuántos quedan afuera', () => {
    const c = contenidoTarjeta({ ...base, servicios: ['a', 'b', 'c', 'd', 'e'] })
    expect(c.productos).toEqual(['a', 'b', 'c'])
    expect(c.masProductos).toBe(2)
  })

  it('las líneas van en orden y salen las tres primeras', () => {
    const c = contenidoTarjeta({
      ...base,
      ciudad: 'Limpio',
      barrio: 'Santa Lucía',
      ficha: { horarios: HORARIOS, factura: true, desde: 2015 }
    })
    expect(c.lineas.map((l) => l.icono)).toEqual(['mapa', 'abierto', 'factura'])
    expect(c.lineas[0].texto).toBe('Limpio · Santa Lucía')
    expect(c.lineas[2].texto).toBe('Da factura')
    expect(c.horarios).toEqual(HORARIOS)
  })

  it('"Desde" con el año, si hay lugar', () => {
    const c = contenidoTarjeta({ ...base, ciudad: 'Luque', ficha: { desde: 2015 } })
    expect(c.lineas).toEqual([
      { icono: 'mapa', texto: 'Luque' },
      { icono: 'calendario', texto: 'Desde 2015' }
    ])
    expect(c.horarios).toBeUndefined()
  })

  it('sin ciudad: "Envía a todo el país" si llega a todo el país; si no, nada de lugar', () => {
    const pais = contenidoTarjeta({ ...base, ficha: { cobertura: { tipo: 'pais' } } })
    expect(pais.lineas[0]).toEqual({ icono: 'envio', texto: 'Envía a todo el país' })
    expect(contenidoTarjeta(base).lineas).toEqual([])
  })

  it('sin ciudad: también dice si envía a Central o a otras ciudades', () => {
    const linea = (cobertura: Cobertura) => contenidoTarjeta({ ...base, ficha: { cobertura } }).lineas[0]?.texto
    expect(linea({ tipo: 'central' })).toBe('Envía a Asunción y Central')
    expect(linea({ tipo: 'ciudades', ciudades: ['Luque'] })).toBe('Envía a Luque')
    expect(linea({ tipo: 'ciudades', ciudades: ['Luque', 'Limpio', 'Itá'] })).toBe('Envía a 3 ciudades')
    expect(linea({ tipo: 'ciudad' })).toBeUndefined()
  })

  it('factura: false no da línea', () => {
    expect(contenidoTarjeta({ ...base, ficha: { factura: false } }).lineas).toEqual([])
  })

  it('una ficha sin nada queda limpia', () => {
    const c = contenidoTarjeta({ rubroNombre: 'Consultoría y servicios a empresas', servicios: [], ficha: {} })
    expect(c).toEqual({ productos: [], masProductos: 0, lineas: [] })
  })

  it('abierto toda la semana sin corte no da línea de abierto', () => {
    const todo = Object.fromEntries(
      ['lu', 'ma', 'mi', 'ju', 'vi', 'sa', 'do'].map((d) => [d, [{ abre: '00:00', cierra: '00:00' }]])
    )
    const c = contenidoTarjeta({ ...base, ficha: { horarios: todo } })
    expect(c.lineas).toEqual([])
    expect(c.horarios).toBeUndefined()
  })
})
