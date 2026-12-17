import { describe, expect, it } from 'vitest'
import {
  aplicarPlantilla,
  armarCobertura,
  filasDeHorarios,
  horariosDeFilas,
  leerAnio,
  pasosDePedido
} from '../src/islands/formulario/horarios'

describe('horarios del formulario', () => {
  it('"Lunes a viernes de 8 a 17" abre de lunes a viernes y cierra el fin de semana', () => {
    const h = horariosDeFilas(aplicarPlantilla(0))
    expect(Object.keys(h ?? {})).toEqual(['lu', 'ma', 'mi', 'ju', 'vi'])
    expect(h?.lu).toEqual([{ abre: '08:00', cierra: '17:00' }])
  })

  it('"Todos los días" abre los siete', () => {
    expect(Object.keys(horariosDeFilas(aplicarPlantilla(2)) ?? {})).toHaveLength(7)
  })

  it('sin ningún día abierto no hay horarios', () => {
    expect(horariosDeFilas(filasDeHorarios(undefined))).toBeUndefined()
  })

  it('ida y vuelta: los horarios vuelven a las mismas filas', () => {
    const h = { sa: [{ abre: '18:00', cierra: '02:00' }] }
    expect(horariosDeFilas(filasDeHorarios(h))).toEqual(h)
  })
})

describe('cobertura y pedido', () => {
  it('la lista de ciudades solo va con "varias ciudades"', () => {
    expect(armarCobertura('ciudades', ['Luque'])).toEqual({ tipo: 'ciudades', ciudades: ['Luque'] })
    expect(armarCobertura('central', ['Luque'])).toEqual({ tipo: 'central' })
    expect(armarCobertura('', [])).toBeUndefined()
  })

  it('los pasos vacíos no cuentan', () => {
    expect(pasosDePedido(['  Escribinos  por WhatsApp ', '', ' '])).toEqual(['Escribinos por WhatsApp'])
  })

  it('el año se lee solo con cuatro cifras', () => {
    expect(leerAnio('2011')).toBe(2011)
    expect(leerAnio('')).toBeUndefined()
    expect(leerAnio('hace 10 años')).toBeNaN()
  })
})
