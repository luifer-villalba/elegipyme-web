import { describe, expect, it } from 'vitest'
import { calcularNivel } from '../src/lib/alta/nivel'
import type { Ficha } from '../src/lib/ficha/esquema'
import { fichaValida } from './apoyo/solicitud'

const completa = (extra: Partial<Ficha> = {}): Ficha => ({
  ...fichaValida(),
  fotos: [{ url: 'https://img.test/fotos/x/1.webp' }, { url: 'https://img.test/fotos/x/2.webp' }],
  pagos: ['efectivo'],
  envio: ['propio'],
  ...extra
})

const destacable = (extra: Partial<Ficha> = {}): Ficha =>
  completa({
    precios: [{ que: 'chipa', desde: 5000 }],
    preguntas: [{ p: '¿Hacen pedidos grandes?', r: 'Sí, con un día de aviso.' }],
    desde: 2010,
    busca: ['harina'],
    ...extra
  })

describe('calcularNivel', () => {
  it('una solicitud mínima queda lista', () => {
    expect(calcularNivel(fichaValida())).toBe('lista')
  })

  it('ficha sin factura sigue en lista', () => {
    const { factura: _, ...sinFactura } = fichaValida()
    expect(calcularNivel(sinFactura)).toBe('lista')
    const { factura: __, ...destacableSinFactura } = destacable()
    expect(calcularNivel(destacableSinFactura)).toBe('destacable')
  })

  it('sin logo no tiene nivel', () => {
    const { logo: _, ...sinLogo } = fichaValida()
    expect(calcularNivel(sinLogo)).toBeNull()
  })

  it('con fotos, pagos y envío queda completa si solo hace envíos', () => {
    expect(calcularNivel(completa())).toBe('completa')
  })

  it('con local y sin horarios no llega a completa', () => {
    expect(calcularNivel(completa({ atencion: ['local'] }))).toBe('lista')
    expect(
      calcularNivel(completa({ atencion: ['local'], horarios: { lu: [{ abre: '08:00', cierra: '17:00' }] } }))
    ).toBe('completa')
  })

  it('con precios, preguntas, año y lo que busca queda destacable', () => {
    expect(calcularNivel(destacable())).toBe('destacable')
    expect(calcularNivel(destacable({ busca: undefined }))).toBe('completa')
  })
})
