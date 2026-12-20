import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { beforeAll, describe, expect, it } from 'vitest'
import Cabecera from '../src/components/ficha/Cabecera.astro'
import muestra from '../src/data/fichas-muestra.json'
import { rubroPorSlug } from '../src/data/rubros'
import { claseNombre, itemsCintaFicha } from '../src/lib/ficha/cabecera'
import { type FichaGuardada, fichaGuardadaSchema } from '../src/lib/ficha/esquema'
import { aVista, type Socio } from '../src/lib/ficha/vista'
import { lugarCabecera, portadaCabecera } from '../src/lib/presentacion'
import Ficha from '../src/pages/[slug]/index.astro'

describe('lugarCabecera', () => {
  it('barrio y ciudad, separados por coma', () => {
    expect(lugarCabecera({ barrio: 'Centro', ciudad: 'Luque' })).toBe('Centro, Luque')
  })
  it('con un solo dato, ese dato', () => {
    expect(lugarCabecera({ ciudad: 'Luque' })).toBe('Luque')
    expect(lugarCabecera({ barrio: 'Centro' })).toBe('Centro')
  })
  it('sin datos, nada', () => {
    expect(lugarCabecera({})).toBeUndefined()
  })
})

describe('portadaCabecera', () => {
  const generada = '/portadas/x-ficha-abc.png'
  it('la imagen local de muestra va tal cual', () => {
    expect(portadaCabecera('/muestra/x-portada.svg', generada)).toBe('/muestra/x-portada.svg')
  })
  it('una foto externa pasa por la portada generada', () => {
    expect(portadaCabecera('https://ejemplo.com/foto.jpg', generada)).toBe(generada)
  })
  it('sin foto, la portada generada', () => {
    expect(portadaCabecera(undefined, generada)).toBe(generada)
  })
})

describe('nombre de la cabecera', () => {
  it('hasta 24 caracteres, .h1; con más, suma h1-largo', () => {
    expect(claseNombre('Ronmariel')).toBe('h1')
    expect(claseNombre('x'.repeat(24))).toBe('h1')
    expect(claseNombre('Potencial Humano Consultora S.A.')).toBe('h1 h1-largo')
  })
})

describe('cinta de la ficha', () => {
  it('junta productos, ciudad, rubro y "Escribile por WhatsApp" si tiene WhatsApp', () => {
    expect(
      itemsCintaFicha({ servicios: ['Aros', 'Anillos'], ciudad: 'Luque', rubro: 'Joyería', whatsapp: true })
    ).toEqual(['Aros', 'Anillos', 'Luque', 'Joyería', 'Escribile por WhatsApp'])
  })
  it('sin WhatsApp no promete escribirle', () => {
    expect(itemsCintaFicha({ servicios: ['Aros'], rubro: 'Joyería', whatsapp: false })).toEqual(['Aros', 'Joyería'])
  })
  it('lo que falta no entra (la cinta sale sola con 4 o más)', () => {
    expect(itemsCintaFicha({ servicios: [], rubro: 'Joyería' })).toEqual(['Joyería'])
  })
  it('los productos largos no entran y como mucho van 6', () => {
    const muchos = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'Un producto con un nombre larguísimo que no entra']
    expect(itemsCintaFicha({ servicios: muchos, rubro: 'R' })).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'R'])
  })
})

describe('Cabecera', () => {
  let container: AstroContainer
  beforeAll(async () => {
    container = await AstroContainer.create()
  })
  const base = muestra[0] as { socia: boolean; datos: Record<string, unknown> }
  const socio = ({ socia = base.socia, ...datos }: Record<string, unknown> = {}) =>
    aVista(fichaGuardadaSchema.parse({ ...base, socia, datos: { ...base.datos, ...datos } }) as FichaGuardada, 2026, {
      muestra: true
    })
  const render = (s: Socio) => container.renderToString(Cabecera, { props: { socio: s } })

  it('va sobre el color plano del rubro, con el nombre en .h1', async () => {
    const s = socio({ nombre: 'Ronmariel' })
    const html = await render(s)
    expect(html).toContain(`background-color:${rubroPorSlug(s.rubro).color}`)
    expect(html).toMatch(/<h1[^>]*class="h1[" ]/)
    expect(html).not.toContain('h1-largo')
  })
  it('nombre largo: h1-largo', async () => {
    expect(await render(socio({ nombre: 'Potencial Humano Consultora S.A.' }))).toContain('h1-largo')
  })
  it('píldora de ciudad solo si hay ciudad; sello solo si es socia', async () => {
    const con = await render(socio({ ciudad: 'Luque', socia: true }))
    expect(con).toContain('data-pildora-ciudad')
    expect(con).toContain('Luque')
    const sin = await render(socio({ ciudad: undefined, barrio: undefined, socia: false }))
    expect(sin).not.toContain('data-pildora-ciudad')
    expect(sin).not.toContain('data-sello')
  })
  it('trama a la derecha desde lg y franja de 24 px en el celular; logo montado', async () => {
    const html = await render(socio())
    expect(html).toMatch(/class="[^"]*hidden lg:block[^"]*"[^>]*data-trama-lado/)
    expect(html).toMatch(/class="[^"]*h-6[^"]*lg:hidden[^"]*"[^>]*data-trama-franja/)
    expect(html).toContain('logo-montado')
  })
})

describe('Página de la ficha en dos columnas', () => {
  let container: AstroContainer
  beforeAll(async () => {
    container = await AstroContainer.create()
  })
  const base = muestra[0] as { datos: Record<string, unknown> }
  const pagina = (datos: Record<string, unknown> = {}) => {
    const s = aVista(
      fichaGuardadaSchema.parse({ ...base, datos: { ...base.datos, ...datos } }) as FichaGuardada,
      2026,
      {
        muestra: true
      }
    )
    return container.renderToString(Ficha, { props: { socio: s }, params: { slug: s.slug } })
  }

  it('grilla lg:grid-cols-[1fr_22rem]; el contacto primero en el HTML y fijo al bajar', async () => {
    const html = await pagina()
    expect(html).toContain('lg:grid-cols-[1fr_22rem]')
    const contacto = html.indexOf('data-contacto')
    expect(contacto).toBeGreaterThan(-1)
    expect(contacto).toBeLessThan(html.indexOf('aria-labelledby="compartir"'))
    expect(html).toMatch(/<aside[^>]*class="[^"]*lg:sticky[^"]*lg:order-2/)
  })
  it('"Desde {año}" se ve en la cabecera, no solo en la cinta (que es aria-hidden)', async () => {
    const html = await pagina({ desde: 2010 })
    expect(html).toMatch(/data-desde[^>]*>[\s\S]*?Desde 2010/)
    expect(await pagina({ desde: undefined })).not.toContain('data-desde')
  })
  it('en el celular el logo montado cae en una franja gris, no encima de la cinta', async () => {
    const html = await pagina()
    const franja = html.search(/<div[^>]*data-lugar-logo/)
    expect(franja).toBeGreaterThan(html.indexOf('</header>'))
    expect(franja).toBeLessThan(html.indexOf('class="cinta cinta-tinta"'))
    expect(html).toMatch(/<div[^>]*class="[^"]*\bpt-14\b[^"]*\blg:pt-0\b[^"]*"[^>]*data-lugar-logo/)
    // La grilla ya no repite el aire del logo.
    expect(html).not.toMatch(/class="contenedor grid[^"]*\bpt-14\b/)
  })
  it('sin teléfono, email ni ciudad no queda un <aside aria-label="Contacto"> vacío ni la columna', async () => {
    expect(await pagina()).toContain('aria-label="Contacto"')
    const sin = await pagina({
      whatsapp: undefined,
      fijo: undefined,
      emailPublico: undefined,
      ciudad: undefined,
      barrio: undefined
    })
    expect(sin).not.toContain('aria-label="Contacto"')
    expect(sin).not.toContain('lg:grid-cols-[1fr_22rem]')
  })
  it('la cinta sale con 4 o más ítems y no con menos', async () => {
    expect(await pagina()).toContain('class="cinta cinta-tinta"')
    const pocas = await pagina({ productos: [], ciudad: undefined, barrio: undefined, desde: undefined })
    expect(pocas).not.toContain('class="cinta cinta-tinta"')
  })
})
