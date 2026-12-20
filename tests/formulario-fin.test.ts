import { describe, expect, it } from 'vitest'
import { borradorVacio } from '../src/lib/alta/formulario/borrador'
import { textoFin } from '../src/lib/alta/formulario/fin'
import { parsearTelefono } from '../src/lib/ficha/limpieza'

describe('pantalla de "Recibimos tu ficha"', () => {
  it('usa el WhatsApp de ventas cuando es el mismo, y arma el link con el nombre', () => {
    const b = borradorVacio()
    b.ficha.nombre = 'Panadería Don Luis & Hijos'
    b.ficha.whatsapp = parsearTelefono('0981123456')
    b.privado.mismoWhatsapp = true
    expect(textoFin(b, 'https://entrepymes.com.py/')).toEqual({
      aviso: 'La revisamos y te avisamos por WhatsApp al 0981 123 456.',
      link: 'entrepymes.com.py/panaderia-don-luis-y-hijos'
    })
  })

  it('usa el WhatsApp de contacto si es otro', () => {
    const b = borradorVacio()
    b.ficha.nombre = 'Ronmariel'
    b.ficha.whatsapp = parsearTelefono('0981123456')
    b.privado.contactoWhatsapp = parsearTelefono('0971222333')
    expect(textoFin(b, 'https://entrepymes.com.py').aviso).toBe(
      'La revisamos y te avisamos por WhatsApp al 0971 222 333.'
    )
  })

  it('sin número ni nombre útil no deja huecos', () => {
    const b = borradorVacio()
    b.ficha.nombre = '***'
    expect(textoFin(b, 'https://entrepymes.com.py')).toEqual({
      aviso: 'La revisamos y te avisamos por WhatsApp.',
      link: ''
    })
  })
})
