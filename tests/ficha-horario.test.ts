import { describe, expect, it } from 'vitest'
import type { Horarios } from '../src/lib/ficha/esquema'
import { diaDeHoy, estadoAhora, filasHorario, resumenSemana } from '../src/lib/ficha/horario'

/** Miércoles 16/12/2026 a las 13:00 en Asunción. */
const MIERCOLES_13 = new Date('2026-12-16T13:00:00-03:00')

const panaderia: Horarios = {
  lu: [{ abre: '06:00', cierra: '19:00' }],
  ma: [{ abre: '06:00', cierra: '19:00' }],
  mi: [{ abre: '06:00', cierra: '19:00' }],
  ju: [{ abre: '06:00', cierra: '19:00' }],
  vi: [{ abre: '06:00', cierra: '19:00' }],
  sa: [{ abre: '06:00', cierra: '13:00' }]
}

const cortado: Horarios = {
  mi: [
    { abre: '08:00', cierra: '12:00' },
    { abre: '15:00', cierra: '19:00' }
  ],
  lu: [{ abre: '07:30', cierra: '12:00' }]
}

describe('estadoAhora', () => {
  it('abierto: dice a qué hora cierra', () => {
    expect(estadoAhora(panaderia, MIERCOLES_13)).toEqual({ abierto: true, texto: 'Abierto · cierra a las 19:00' })
  })
  it('cerrado al mediodía: abre hoy a la tarde', () => {
    expect(estadoAhora(cortado, MIERCOLES_13)).toEqual({ abierto: false, texto: 'Cerrado · abre hoy a las 15:00' })
  })
  it('cerrado a la noche: abre mañana', () => {
    expect(estadoAhora(panaderia, new Date('2026-12-16T20:00:00-03:00'))).toEqual({
      abierto: false,
      texto: 'Cerrado · abre mañana a las 6:00'
    })
  })
  it('cerrado varios días: abre el lunes', () => {
    expect(estadoAhora(cortado, new Date('2026-12-17T10:00:00-03:00'))?.texto).toBe(
      'Cerrado · abre el lunes a las 7:30'
    )
  })
  it('sábado a la tarde, domingo cerrado: abre el lunes', () => {
    expect(estadoAhora(panaderia, new Date('2026-12-19T14:00:00-03:00'))?.texto).toBe(
      'Cerrado · abre el lunes a las 6:00'
    )
  })
  it('solo abre los miércoles: el miércoles a la noche abre el miércoles que viene', () => {
    expect(
      estadoAhora({ mi: [{ abre: '08:00', cierra: '12:00' }] }, new Date('2026-12-16T20:00:00-03:00'))?.texto
    ).toBe('Cerrado · abre el miércoles a las 8:00')
  })
  it('la hora es la de Asunción, no la de la máquina', () => {
    // 22:30 UTC del miércoles = 19:30 en Asunción: ya cerró.
    expect(estadoAhora(panaderia, new Date('2026-12-16T22:30:00Z'))?.abierto).toBe(false)
    // 21:59 UTC = 18:59 en Asunción: todavía abierto.
    expect(estadoAhora(panaderia, new Date('2026-12-16T21:59:00Z'))?.abierto).toBe(true)
  })
  it('en junio también es UTC−3 (sin horario de invierno desde octubre de 2024)', () => {
    // 09:00 UTC del miércoles 17/6 = 6:00 en Asunción: recién abrió (con UTC−4 serían las 5:00).
    expect(estadoAhora(panaderia, new Date('2026-06-17T09:00:00Z'))).toEqual({
      abierto: true,
      texto: 'Abierto · cierra a las 19:00'
    })
    // 02:30 UTC del jueves 18/6 = miércoles 23:30 en Asunción.
    expect(diaDeHoy(new Date('2026-06-18T02:30:00Z'))).toBe(2)
    expect(estadoAhora(panaderia, new Date('2026-06-18T02:30:00Z'))?.texto).toBe('Cerrado · abre mañana a las 6:00')
  })
  it('con una fecha inválida no dice nada', () => {
    expect(estadoAhora(panaderia, new Date('no es fecha'))).toBeUndefined()
    expect(diaDeHoy(new Date('no es fecha'))).toBeUndefined()
  })
  it('justo a la hora de cierre ya está cerrado; justo a la de apertura, abierto', () => {
    expect(estadoAhora(panaderia, new Date('2026-12-16T19:00:00-03:00'))?.abierto).toBe(false)
    expect(estadoAhora(panaderia, new Date('2026-12-16T06:00:00-03:00'))?.abierto).toBe(true)
  })
  it('sin horarios no dice nada', () => {
    expect(estadoAhora(undefined, MIERCOLES_13)).toBeUndefined()
    expect(estadoAhora({}, MIERCOLES_13)).toBeUndefined()
    expect(estadoAhora({ lu: [] }, MIERCOLES_13)).toBeUndefined()
  })

  describe('franja que cruza la medianoche', () => {
    const bar: Horarios = { vi: [{ abre: '18:00', cierra: '02:00' }], do: [{ abre: '20:00', cierra: '01:00' }] }
    it('viernes 23:00: abierto hasta las 2:00', () => {
      expect(estadoAhora(bar, new Date('2026-12-18T23:00:00-03:00'))).toEqual({
        abierto: true,
        texto: 'Abierto · cierra a las 2:00'
      })
    })
    it('sábado 01:00 (madrugada): sigue abierto', () => {
      expect(estadoAhora(bar, new Date('2026-12-19T01:00:00-03:00'))).toEqual({
        abierto: true,
        texto: 'Abierto · cierra a las 2:00'
      })
    })
    it('sábado 03:00: cerrado, abre el domingo', () => {
      expect(estadoAhora(bar, new Date('2026-12-19T03:00:00-03:00'))?.texto).toBe('Cerrado · abre mañana a las 20:00')
    })
    it('del domingo al lunes da la vuelta a la semana', () => {
      expect(estadoAhora(bar, new Date('2026-12-21T00:30:00-03:00'))).toEqual({
        abierto: true,
        texto: 'Abierto · cierra a las 1:00'
      })
    })
    it('viernes 17:00: abre hoy', () => {
      expect(estadoAhora(bar, new Date('2026-12-18T17:00:00-03:00'))?.texto).toBe('Cerrado · abre hoy a las 18:00')
    })
    it('sábado 22:00 a 02:00: el domingo a la 01:00 sigue abierto', () => {
      const sabado: Horarios = { sa: [{ abre: '22:00', cierra: '02:00' }] }
      expect(estadoAhora(sabado, new Date('2026-12-20T01:00:00-03:00'))).toEqual({
        abierto: true,
        texto: 'Abierto · cierra a las 2:00'
      })
    })
    it('domingo 22:00 a 02:00: el lunes a la 01:00 sigue abierto', () => {
      const domingo: Horarios = { do: [{ abre: '22:00', cierra: '02:00' }] }
      expect(estadoAhora(domingo, new Date('2026-12-21T01:00:00-03:00'))).toEqual({
        abierto: true,
        texto: 'Abierto · cierra a las 2:00'
      })
      expect(estadoAhora(domingo, new Date('2026-12-21T03:00:00-03:00'))?.texto).toBe(
        'Cerrado · abre el domingo a las 22:00'
      )
    })
    it('un día común de 8:00 a 17:00 no cambia', () => {
      const comun: Horarios = { mi: [{ abre: '08:00', cierra: '17:00' }] }
      expect(estadoAhora(comun, MIERCOLES_13)).toEqual({ abierto: true, texto: 'Abierto · cierra a las 17:00' })
      expect(estadoAhora(comun, new Date('2026-12-17T01:00:00-03:00'))?.abierto).toBe(false)
    })
  })
})

describe('filasHorario', () => {
  it('siete filas de lunes a domingo, con Cerrado y dos franjas', () => {
    expect(filasHorario(cortado)).toEqual([
      { dia: 'Lunes', texto: '7:30 a 12:00' },
      { dia: 'Martes', texto: 'Cerrado' },
      { dia: 'Miércoles', texto: '8:00 a 12:00 y 15:00 a 19:00' },
      { dia: 'Jueves', texto: 'Cerrado' },
      { dia: 'Viernes', texto: 'Cerrado' },
      { dia: 'Sábado', texto: 'Cerrado' },
      { dia: 'Domingo', texto: 'Cerrado' }
    ])
  })
  it('la franja que cruza la medianoche dice "(del día siguiente)"', () => {
    const filas = filasHorario({ vi: [{ abre: '18:00', cierra: '02:00' }], sa: [{ abre: '08:00', cierra: '17:00' }] })
    expect(filas[4]).toEqual({ dia: 'Viernes', texto: '18:00 a 2:00 (del día siguiente)' })
    expect(filas[5]).toEqual({ dia: 'Sábado', texto: '8:00 a 17:00' })
  })
  it('sin ningún horario no hay filas', () => {
    expect(filasHorario(undefined)).toEqual([])
    expect(filasHorario({})).toEqual([])
  })
})

describe('con las fichas de muestra', () => {
  it('horario cortado de Confecciones Mburucuyá', async () => {
    const { default: muestras } = await import('../src/data/fichas-muestra.json')
    const h = muestras.find((m) => m.slug === 'muestra-confecciones-mburucuya')?.datos.horarios as Horarios
    expect(estadoAhora(h, MIERCOLES_13)?.texto).toBe('Cerrado · abre hoy a las 14:00')
    expect(filasHorario(h)[0]).toEqual({ dia: 'Lunes', texto: '8:00 a 12:00 y 14:00 a 18:30' })
    expect(filasHorario(h)[6]).toEqual({ dia: 'Domingo', texto: 'Cerrado' })
  })
})

describe('resumenSemana', () => {
  const f = { abre: '06:00', cierra: '19:00' }
  it('junta los días seguidos con el mismo horario y saltea los cerrados', () => {
    const h: Horarios = { lu: [f], ma: [f], mi: [f], ju: [f], vi: [f], sa: [{ abre: '06:00', cierra: '13:00' }] }
    expect(resumenSemana(h)).toEqual(['Lunes a viernes: 6:00 a 19:00', 'Sábado: 6:00 a 13:00'])
  })
  it('dos días seguidos van con "y"; uno suelto, solo', () => {
    expect(resumenSemana({ lu: [f], ma: [f], ju: [f] })).toEqual([
      'Lunes y martes: 6:00 a 19:00',
      'Jueves: 6:00 a 19:00'
    ])
  })
  it('con cortes al mediodía', () => {
    expect(
      resumenSemana({
        sa: [
          { abre: '08:00', cierra: '12:00' },
          { abre: '14:00', cierra: '18:30' }
        ]
      })
    ).toEqual(['Sábado: 8:00 a 12:00 y 14:00 a 18:30'])
  })
  it('sin horarios, nada', () => {
    expect(resumenSemana(undefined)).toEqual([])
    expect(resumenSemana({ lu: [] })).toEqual([])
  })
})
