import { describe, expect, it } from 'vitest'
import { VISTA_VACIA, vistaPreviaHtml } from '../src/lib/alta/formulario/vista-previa'
import camposPrivados from '../src/lib/ficha/campos-privados.json'
import { fichaValida, privadoValido } from './apoyo/solicitud'

const sinImagenes = { fotos: [] }
const PROHIBIDOS = ['undefined', '—', 'Sin datos', 'null', 'NaN', '[object Object]']

describe('vista previa de la ficha', () => {
  it('vacía muestra solo el aviso', () => {
    const html = vistaPreviaHtml({}, sinImagenes)
    expect(html).toContain(VISTA_VACIA)
    expect(html).not.toContain('<section')
    expect(VISTA_VACIA).toBe('Tu ficha va a aparecer acá mientras la cargás.')
  })

  it('escapa lo que escribe la persona', () => {
    const html = vistaPreviaHtml({ nombre: '<b>X</b>', frase: '"><img src=x onerror=alert(1)>' }, sinImagenes)
    expect(html).not.toContain('<b>X</b>')
    expect(html).toContain('&lt;b&gt;X&lt;/b&gt;')
    expect(html).not.toContain('<img src=x')
  })

  it('no pone imágenes que no sean blob: o https:', () => {
    const html = vistaPreviaHtml({ nombre: 'X' }, { logo: 'javascript:alert(1)', fotos: [{ url: 'data:text/html,x' }] })
    expect(html).not.toContain('javascript:')
    expect(html).not.toContain('data:text')
  })

  it('nunca muestra relleno, completa o a medias', () => {
    const completa = vistaPreviaHtml(
      { ...fichaValida(), precios: [{ que: 'Chipa', desde: 25000 }], busca: ['harina'] },
      { logo: 'blob:https://x/1', fotos: [{ url: 'blob:https://x/2', pie: 'Mesa' }, { url: 'blob:https://x/3' }] }
    )
    const aMedias = vistaPreviaHtml(
      { nombre: 'Doña Rosa', productos: ['', 'chipa'], precios: [{ que: '' }], whatsapp: {}, cobertura: {} },
      sinImagenes
    )
    for (const html of [completa, aMedias]) for (const p of PROHIBIDOS) expect(html).not.toContain(p)
    expect(completa).toContain('Desde Gs. 25.000')
    expect(completa).toContain('Qué ofrece')
    expect(completa).toContain('Lo que busca')
    expect(completa).toContain('0981 234 567')
    expect(completa).toContain('Mesa')
  })

  it('sin nada para ofrecer no hay sección "Qué ofrece"', () => {
    const html = vistaPreviaHtml({ nombre: 'X', precios: [] }, sinImagenes)
    expect(html).not.toContain('Qué ofrece')
  })

  it('con factura: false no dice nada de factura', () => {
    const html = vistaPreviaHtml({ ...fichaValida(), factura: false }, sinImagenes)
    expect(html.toLowerCase()).not.toContain('factura')
    expect(vistaPreviaHtml({ ...fichaValida(), factura: true }, sinImagenes)).toContain('Emite factura legal')
  })

  it('ningún dato privado llega al HTML, aunque venga mezclado en la ficha', () => {
    const privado = privadoValido()
    const html = vistaPreviaHtml({ ...fichaValida(), ...privado, ruc: '80012345-6' }, sinImagenes)
    for (const clave of camposPrivados) expect(html).not.toContain(clave)
    expect(html).not.toContain(privado.contactoNombre)
    expect(html).not.toContain('80012345')
  })
})
