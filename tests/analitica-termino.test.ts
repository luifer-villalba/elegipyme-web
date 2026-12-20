import { describe, expect, it } from 'vitest'
import { tarjetaHtml } from '../src/islands/tarjeta-html'

const datos = {
  slug: 'panaderia',
  nombre: 'Panadería',
  rubro: 'alimentos',
  rubroNombre: 'Alimentos y bebidas',
  contenido: { productos: [], masProductos: 0, lineas: [] },
  iniciales: 'P',
  avatar: '',
  whatsapp: '595981000000'
}
const base = { mensaje: 'Hola', origen: 'busqueda' }

describe('lo buscado viaja con los clics (EP-064)', () => {
  it('desde el buscador, WhatsApp y el link a la ficha llevan el slug y el término', () => {
    const html = tarjetaHtml(datos, { ...base, termino: '  chipa  ' })
    expect(html).toContain('data-evento="whatsapp" data-socio="panaderia" data-origen="busqueda" data-termino="chipa"')
    expect(html).toContain('data-evento="ficha" data-socio="panaderia" data-origen="busqueda" data-termino="chipa"')
  })

  it('el término se corta a 100 caracteres y se escapa', () => {
    const html = tarjetaHtml(datos, { ...base, termino: `"${'a'.repeat(150)}` })
    expect(html).toContain(`data-termino="&quot;${'a'.repeat(99)}"`)
  })

  it('sin término, la tarjeta no manda nada de más', () => {
    const html = tarjetaHtml(datos, base)
    expect(html).not.toContain('data-termino')
    expect(html).not.toContain('data-evento="ficha"')
  })
})
