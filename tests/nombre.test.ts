import { describe, expect, it } from 'vitest'
import { SITE_NAME } from '../src/config'
import { mensajePedido } from '../src/lib/ficha/pedido'
import { MENSAJE_WHATSAPP } from '../src/lib/mensaje'

describe('nombre del sitio', () => {
  it('se llama Entre Pymes', () => expect(SITE_NAME).toBe('Entre Pymes'))
  it('el WhatsApp saluda con el nombre nuevo', () => {
    expect(MENSAJE_WHATSAPP).toBe('Hola, te encontré en Entre Pymes')
    expect(mensajePedido([])).toBe('Hola, te encontré en Entre Pymes. Quiero consultar por sus productos.')
  })
})
