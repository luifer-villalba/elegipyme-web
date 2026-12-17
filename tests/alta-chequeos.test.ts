import { describe, expect, it } from 'vitest'
import { armarChequeos, type Candidata, nombreParecido } from '../src/lib/alta/chequeos'
import { fichaValida, privadoValido } from './apoyo/solicitud'

describe('nombreParecido', () => {
  it.each([
    ['Dulces Mirta', 'Dulces Mirta Express', true],
    ['Panadería Don Luis', 'PANADERIA DON LUIS S.A.', true],
    ['Rincon de Paz', 'Rincón de Pas', true],
    ['Ferretería Sur', 'Joyería Norte', false],
    ['Pan', 'Panadería', false]
  ])('"%s" y "%s" → %s', (a, b, esperado) => {
    expect(nombreParecido(a, b)).toBe(esperado)
  })
})

describe('armarChequeos', () => {
  const ficha = fichaValida()
  const privado = { ...privadoValido(), ruc: '80012345-6' }
  const chequear = (candidatas: Candidata[], logo = { ancho: 400, alto: 400 }) =>
    armarChequeos({ ficha, privado, logo, candidatas, padron: null })

  it('avisa el mismo WhatsApp, el mismo RUC y el nombre parecido', () => {
    const r = chequear([
      { id: '1', nombre: 'Otra', whatsapp: ficha.whatsapp?.whatsapp },
      { id: '2', nombre: 'Otra más', ruc: '80012345-6' },
      { id: '3', nombre: 'Panificados Doña Rosa SRL' },
      { id: '4', nombre: 'Ferretería Sur' }
    ])
    expect(r.duplicados).toEqual([
      'Mismo WhatsApp que "Otra"',
      'Mismo RUC que "Otra más"',
      'Nombre parecido a "Panificados Doña Rosa SRL"'
    ])
  })

  it('una candidata que coincide en todo da una sola línea, la del WhatsApp', () => {
    const r = chequear([{ id: '1', nombre: ficha.nombre, whatsapp: ficha.whatsapp?.whatsapp, ruc: '80012345-6' }])
    expect(r.duplicados).toEqual([`Mismo WhatsApp que "${ficha.nombre}"`])
  })

  it('el logo de menos de 200 px de lado queda chico', () => {
    expect(chequear([], { ancho: 150, alto: 400 }).logo).toBe('chico')
    expect(chequear([], { ancho: 200, alto: 200 }).logo).toBe('ok')
  })

  it('celular y padrón', () => {
    const r = armarChequeos({ ficha, privado, logo: { ancho: 400, alto: 400 }, candidatas: [], padron: 'revisar' })
    expect(r).toMatchObject({ celular: true, socia: 'revisar', duplicados: [] })
  })
})
