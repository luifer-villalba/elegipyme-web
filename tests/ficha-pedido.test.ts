import { describe, expect, it } from 'vitest'
import { urlWhatsApp } from '../src/lib/ficha/limpieza'
import { guaranies, linkWhatsApp, mensajePedido } from '../src/lib/ficha/pedido'

describe('mensajePedido', () => {
  it('sin items pregunta por los productos', () => {
    expect(mensajePedido([])).toBe('Hola, te encontré en Entre Pymes. Quiero consultar por sus productos.')
  })
  it('con items, uno por renglón', () => {
    expect(mensajePedido(['Torta de cumpleaños', 'Bocaditos para eventos, ciento'])).toBe(
      'Hola, te encontré en Entre Pymes. Quiero consultar por:\n- Torta de cumpleaños\n- Bocaditos para eventos, ciento'
    )
  })
})

describe('linkWhatsApp', () => {
  it('arma el link de wa.me', () => {
    expect(linkWhatsApp('595981123456', 'Hola')).toBe('https://wa.me/595981123456?text=Hola')
  })
  it('comillas, & y saltos de línea quedan bien codificados', () => {
    const mensaje = mensajePedido(['Torta "Selva negra" & bocaditos', 'Chipa\n100 unidades', 'Pan #1 ?=50%'])
    const link = linkWhatsApp('595981123456', mensaje)
    const url = new URL(link)
    expect(url.origin + url.pathname).toBe('https://wa.me/595981123456')
    expect([...url.searchParams.keys()]).toEqual(['text'])
    expect(url.hash).toBe('')
    expect(link.split('?text=')[1]).not.toMatch(/["&\n# ?=]/)
    expect(decodeURIComponent(link.split('?text=')[1])).toBe(mensaje)
    expect(url.searchParams.get('text')).toBe(mensaje)
  })
  it('urlWhatsApp de limpieza usa el mismo armado', () => {
    expect(urlWhatsApp('595981123456', 'Hola & chau')).toBe(linkWhatsApp('595981123456', 'Hola & chau'))
  })
})

describe('guaranies', () => {
  it('con punto de miles, como se escribe en Paraguay', () => {
    expect(guaranies(18000)).toBe('Gs. 18.000')
    expect(guaranies(1200000)).toBe('Gs. 1.200.000')
    expect(guaranies(500)).toBe('Gs. 500')
  })
})
