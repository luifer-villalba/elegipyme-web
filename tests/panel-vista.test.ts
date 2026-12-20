import { describe, expect, it } from 'vitest'
import { consultaFiltro, fechaCorta, filaHtml, filasPrivados, textosChequeos } from '../src/lib/alta/panel/vista-panel'

describe('vista del panel', () => {
  it('fecha corta desde el formato de D1', () => {
    expect(fechaCorta('2026-12-17 14:05:00')).toBe('17/12/2026')
    expect(fechaCorta('cualquier cosa')).toBe('')
  })
  it('filtros: estado o pendiente', () => {
    expect(consultaFiltro('recibida')).toBe('estado=recibida')
    expect(consultaFiltro('pendiente')).toBe('pendiente=1')
  })
  it('chequeos: alertas primero; si no hay, lo dice', () => {
    expect(textosChequeos({ duplicados: [], celular: true, logo: 'ok', socia: null })).toEqual([
      { texto: 'Ninguna alerta', alerta: false }
    ])
    const r = textosChequeos({
      duplicados: ['Mismo WhatsApp que "X"'],
      celular: false,
      logo: 'chico',
      socia: 'no-coincide'
    })
    expect(r.map((x) => x.texto)).toEqual([
      'Mismo WhatsApp que "X"',
      'El WhatsApp no es un celular',
      'El logo es chico: se va a ver borroso',
      'Dice que es socia y no está en el padrón'
    ])
    expect(textosChequeos(null)).toEqual([])
  })
  it('privados: solo filas con dato, con etiquetas legibles', () => {
    const f = filasPrivados({
      contactoNombre: 'Rosa',
      contactoCargo: 'dueno',
      contactoWhatsapp: { whatsapp: '595981000000', llamar: '+595981000000', mostrar: '0981 000 000' },
      ruc: '80000000-1',
      esSocia: 'quiero'
    })
    expect(f).toEqual([
      { dt: 'Contacto', dd: 'Rosa' },
      { dt: 'Qué es en el negocio', dd: 'Dueño o dueña' },
      { dt: 'WhatsApp', dd: '0981 000 000', whatsapp: '595981000000' },
      { dt: 'RUC', dd: '80000000-1' },
      { dt: 'Socia de Asomipymes', dd: 'Quiere serlo' }
    ])
    expect(filasPrivados(null)).toEqual([])
  })
  it('privados: "¿Es su negocio?" sale primero; una solicitud de antes, sin el dato, no la muestra', () => {
    expect(filasPrivados({ esDueno: true, contactoNombre: 'Rosa' })[0]).toEqual({ dt: '¿Es su negocio?', dd: 'Sí' })
    expect(filasPrivados({ esDueno: false, contactoNombre: 'Rosa' })[0]).toEqual({
      dt: '¿Es su negocio?',
      dd: 'No, la conoce'
    })
    expect(filasPrivados({ contactoNombre: 'Rosa' }).map((x) => x.dt)).toEqual(['Contacto'])
    expect(filasPrivados({ esDueno: 'si', contactoNombre: 'Rosa' }).map((x) => x.dt)).toEqual(['Contacto'])
  })
  it('privados: el motivo sin factura sale después de la razón social, y sin dato no sale', () => {
    const f = filasPrivados({ razonSocial: 'Rosa SRL', motivoSinFactura: 'Todavía no tengo timbrado.', esSocia: 'no' })
    expect(f.map((x) => x.dt)).toEqual(['Razón social', 'Por qué no da factura', 'Socia de Asomipymes'])
    expect(f[1]?.dd).toBe('Todavía no tengo timbrado.')
    expect(filasPrivados({ razonSocial: 'Rosa SRL' }).map((x) => x.dt)).not.toContain('Por qué no da factura')
  })
  it('fila: escapa el nombre y cuenta alertas', () => {
    const h = filaHtml({
      id: 'a1',
      estado: 'recibida',
      nombre: '<b>Doña & Rosa</b>',
      rubro: null,
      ciudad: 'Luque',
      socia: false,
      verificada: false,
      pendiente: true,
      creada: '2026-12-17 10:00:00',
      chequeos: { duplicados: ['a', 'b'], celular: true, logo: 'ok', socia: null }
    })
    expect(h).toContain('&lt;b&gt;Doña &amp; Rosa&lt;/b&gt;')
    expect(h).toContain('Luque · 17/12/2026')
    expect(h).toContain('Pendiente de publicar · 2 alertas')
    expect(h).toContain('data-abrir="a1"')
  })
})
