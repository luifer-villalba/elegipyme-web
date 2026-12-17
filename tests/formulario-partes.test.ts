import { describe, expect, it } from 'vitest'
import { PARTES, partesHechas, sugerencias, TEXTO_PARTES } from '../src/lib/alta/formulario/partes'
import { fichaValida } from './apoyo/solicitud'

const completa = (): Record<string, unknown> => ({
  ...fichaValida(),
  factura: true,
  pagos: ['efectivo'],
  envio: ['propio'],
  desde: 2010
})

describe('partesHechas', () => {
  it('una ficha vacía tiene 0 de 7', () => {
    const r = partesHechas({}, 0)
    expect(r.hechas).toBe(0)
    expect(r.total).toBe(7)
    expect(r.faltan).toEqual([...PARTES])
  })

  it('la ficha lista sin fotos no cuenta Fotos', () => {
    const r = partesHechas(fichaValida() as Record<string, unknown>, 0)
    expect(r.faltan).toContain('Fotos')
    expect(sugerencias(fichaValida() as Record<string, unknown>, 0).map((s) => s.campo)).toContain('fotos')
  })

  it('lo que no aplica cuenta como completo: sin horarios y solo envíos', () => {
    const f = { ...fichaValida(), atencion: ['envios'] } as Record<string, unknown>
    expect(partesHechas(f, 0).faltan).not.toContain('Dónde y cuándo')
  })

  it('con atención en local, faltan horarios para Dónde y cuándo', () => {
    const f = { ...fichaValida(), atencion: ['local'] } as Record<string, unknown>
    expect(partesHechas(f, 0).faltan).toContain('Dónde y cuándo')
    const con = { ...f, horarios: { lunes: [{ de: '08:00', a: '17:00' }] } }
    expect(partesHechas(con, 0).faltan).not.toContain('Dónde y cuándo')
  })

  it('una ficha completa con 2 fotos tiene 7 de 7', () => {
    expect(partesHechas(completa(), 2).hechas).toBe(7)
    expect(TEXTO_PARTES(7)).toBe('Tu ficha tiene 7 de 7 partes')
  })
})

describe('sugerencias', () => {
  it('nunca pasa de 3, en orden, con el paso del campo', () => {
    const s = sugerencias({ atencion: ['local'] }, 0)
    expect(s.map((x) => x.campo)).toEqual(['horarios', 'fotos', 'pagos'])
    expect(s.map((x) => x.paso)).toEqual([4, 3, 5])
  })

  it('solo propone lo que falta', () => {
    const s = sugerencias({ ...completa(), horarios: { lunes: [{ de: '08:00', a: '17:00' }] } }, 2)
    expect(s.map((x) => x.campo)).toEqual(['precios', 'busca'])
  })

  it('ningún texto tiene una cifra inventada', () => {
    for (const s of sugerencias({}, 0)) {
      if (s.campo === 'fotos') expect(s.texto.match(/\d+/g)).toEqual(['2'])
      else expect(s.texto).not.toMatch(/\d/)
    }
  })
})

describe('sugerencias de horarios', () => {
  it('no pide horarios a quien solo atiende a domicilio u online', () => {
    const f = { ...fichaValida(), atencion: ['domicilio'], horarios: undefined } as Record<string, unknown>
    expect(sugerencias(f, 3).map((s) => s.campo)).not.toContain('horarios')
  })

  it('pide horarios a quien atiende en local y no los cargó', () => {
    const f = { ...fichaValida(), atencion: ['local'], horarios: undefined } as Record<string, unknown>
    expect(sugerencias(f, 3).map((s) => s.campo)).toContain('horarios')
  })
})
