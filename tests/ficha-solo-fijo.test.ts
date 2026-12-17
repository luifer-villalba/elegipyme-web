import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { beforeAll, describe, expect, it } from 'vitest'
import ArmaTuPedido from '../src/components/ficha/ArmaTuPedido.astro'
import Cabecera from '../src/components/ficha/Cabecera.astro'
import HorariosYDonde from '../src/components/ficha/HorariosYDonde.astro'
import Ficha from '../src/pages/[slug]/index.astro'
import ejemplo from '../src/data/fichas-ejemplo.json'
import { vcard } from '../src/lib/compartir'
import { type FichaGuardada, fichaGuardadaSchema } from '../src/lib/ficha/esquema'
import { aVista } from '../src/lib/ficha/vista'
import { datosEstructurados } from '../src/lib/schema'

let container: AstroContainer
beforeAll(async () => {
  container = await AstroContainer.create()
})

const WA = { whatsapp: '595981000000', llamar: '+595981000000', mostrar: '0981 000 000' }
const FIJO = { llamar: '+59521000000', mostrar: '021 000 000' }
const PRECIOS = [{ que: 'Pan, docena', desde: 18000 }]

/** Ficha con la forma nueva: el fijo en `fijo` y sin `whatsapp`. */
function conTelefonos(tels: { whatsapp?: typeof WA; fijo?: typeof FIJO }) {
  const base = fichaGuardadaSchema.parse(ejemplo[0])
  const f = {
    ...base,
    datos: { ...base.datos, whatsapp: undefined, fijo: undefined, emailPublico: undefined, precios: PRECIOS, ...tels }
  }
  return aVista(fichaGuardadaSchema.parse(f) as FichaGuardada, 2026)
}

describe('Pyme solo con teléfono fijo (sin WhatsApp)', () => {
  const socio = conTelefonos({ fijo: FIJO })

  it('la cabecera tiene "Llamar" al fijo y "Guardar contacto", sin botón de WhatsApp', async () => {
    const html = await container.renderToString(Cabecera, { props: { socio, portada: '/x.png' } })
    expect(html).toContain('href="tel:+59521000000"')
    expect(html).toContain('Llamar')
    expect(html).toContain('Guardar contacto')
    expect(html).not.toContain('wa.me')
  })

  it('la vCard lleva el fijo como TEL de trabajo', () => {
    expect(vcard(socio)).toContain('TEL;TYPE=WORK:+59521000000')
  })

  it('el JSON-LD lleva telephone', () => {
    expect(datosEstructurados(socio, '/x.png').telephone).toBe('+59521000000')
  })

  it('no hay pedido aunque haya precios', async () => {
    const html = await container.renderToString(ArmaTuPedido, { props: { ficha: socio.ficha, slug: socio.slug } })
    expect(html).not.toContain('t-pedido')
  })

  it('la página no tiene barra de WhatsApp ni pedido, y sí "Llamar"', async () => {
    const html = await container.renderToString(Ficha, { props: { socio }, params: { slug: socio.slug } })
    expect(html).not.toContain('data-barra-whatsapp')
    expect(html).not.toContain('t-pedido')
    expect(html).not.toContain('wa.me')
    expect(html).toContain('href="tel:+59521000000"')
  })
})

describe('Fila "Teléfono" en horarios y contacto', () => {
  const donde = (ficha: object) => container.renderToString(HorariosYDonde, { props: { ficha, slug: 'x' } })

  it('el fijo aparece una sola vez si es el mismo número que el WhatsApp', async () => {
    const html = await donde({ whatsapp: WA, fijo: { llamar: WA.llamar, mostrar: WA.mostrar } })
    expect(html).not.toContain('tel:')
  })

  it('con WhatsApp y un fijo distinto, el fijo va en su fila', async () => {
    const html = await donde({ whatsapp: WA, fijo: FIJO })
    expect(html.match(/tel:\+59521000000/g)).toHaveLength(1)
  })
})
