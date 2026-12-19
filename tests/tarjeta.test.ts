import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { beforeAll, describe, expect, it } from 'vitest'
import TarjetaSocio from '../src/components/TarjetaSocio.astro'
import { MENSAJE_WHATSAPP } from '../src/config'
import ejemplo from '../src/data/fichas-ejemplo.json'
import muestra from '../src/data/fichas-muestra.json'
import { aDocumento } from '../src/lib/busqueda/documento'
import { type FichaGuardada, fichaGuardadaSchema } from '../src/lib/ficha/esquema'
import { aVista, type Socio } from '../src/lib/ficha/vista'
import { claseAvatar, rubroYCiudad } from '../src/lib/presentacion'
import { iniciales } from '../src/lib/texto'
import { esc, fraseBusquedaHtml, tarjetaHtml, textoTarjeta } from '../src/islands/tarjeta-html'
import { crearMotor, resaltar } from '../src/lib/busqueda/motor'
import sinonimos from '../src/data/sinonimos.json'

let container: AstroContainer
beforeAll(async () => {
  container = await AstroContainer.create()
})

const aSocio = (f: unknown, esMuestra = false): Socio =>
  aVista(fichaGuardadaSchema.parse(f) as FichaGuardada, 2026, { muestra: esMuestra })

/** Mismo HTML salvo espacios entre etiquetas y saltos de línea. */
const normalizar = (html: string) =>
  html
    .replace(/<!--.*?-->/gs, '')
    .replace(/>\s+</g, '><')
    .replace(/\s+/g, ' ')
    .replace(/>\s+/g, '>')
    .replace(/\s+</g, '<')
    .trim()

const astro = (socio: Socio) => container.renderToString(TarjetaSocio, { props: { socio, origen: 'inicio' } })

/** La tarjeta del navegador con los mismos datos que le llegan a la isla. */
function navegador(s: Socio, iconoWa: string): string {
  const texto = textoTarjeta(s)
  return tarjetaHtml(
    {
      slug: s.slug,
      nombre: s.nombre,
      rubro: s.rubro,
      meta: rubroYCiudad(s),
      fraseHtml: texto ? esc(texto) : undefined,
      whatsapp: s.telefono?.whatsapp,
      logo: s.logo,
      iniciales: iniciales(s.nombre),
      avatar: claseAvatar(s.slug),
      socia: s.socia
    },
    { iconoWa, mensaje: MENSAJE_WHATSAPP, origen: 'inicio' }
  )
}

const icono = (html: string) => html.match(/<svg.*?<\/svg>/s)?.[0] ?? ''

describe('tarjeta de socio', () => {
  const rosa = aSocio(muestra[0], true)
  const benitez = aSocio(muestra[1], true)

  it('muestra logo, nombre, frase, rubro y ciudad y el sello de socia', async () => {
    const html = await astro(rosa)
    expect(html).toContain('src="/muestra/panificados-dona-rosa-logo.svg"')
    expect(html).toContain('Panificados Doña Rosa')
    expect(html).toContain('Pan de horno de barro, tortas y bocaditos')
    expect(html).toContain(rubroYCiudad(rosa))
    expect(html).toContain('Socio Asomipymes')
    expect(html).toContain('Ver ficha')
    expect(html).toContain('wa.me/595981000001')
  })

  it('lleva el color de su rubro: la clase rubro-<slug> y el punto', async () => {
    const html = await astro(rosa)
    expect(html).toContain(`rubro-${rosa.rubro}`)
    expect(html).toContain('tarjeta-socio')
    expect(html).toContain('punto-rubro')
    expect(html).toContain('marco-avatar')
    const nav = navegador(rosa, '')
    expect(nav).toContain(`rubro-${rosa.rubro}`)
    expect(nav).toContain('punto-rubro')
  })

  it('sin socia no hay sello', async () => {
    expect(await astro(benitez)).not.toContain('Socio Asomipymes')
  })

  it('la frase va antes que la descripción; sin frase, la descripción', () => {
    expect(textoTarjeta({ especialidad: 'Frase', descripcion: 'Desc' })).toBe('Frase')
    expect(textoTarjeta({ descripcion: 'Desc' })).toBe('Desc')
    expect(textoTarjeta({})).toBeUndefined()
  })

  it('sin logo, frase, descripción ni WhatsApp: iniciales y solo "Ver ficha", sin párrafos vacíos', async () => {
    const base = fichaGuardadaSchema.parse(ejemplo[0])
    const pelada = aSocio({
      ...base,
      socia: false,
      datos: { ...base.datos, logo: undefined, frase: undefined, descripcion: undefined, whatsapp: undefined }
    })
    const html = await astro(pelada)
    expect(html).not.toContain('<img')
    expect(html).not.toContain('recorte-2')
    expect(html).not.toContain('boton-whatsapp')
    expect(html).toContain(iniciales(pelada.nombre))
    expect(html).not.toMatch(/<p[^>]*>\s*<\/p>/)
  })

  it('la del navegador da el mismo HTML que la de Astro', async () => {
    for (const s of [rosa, benitez, aSocio(ejemplo[0]), aSocio(ejemplo[1])]) {
      const html = await astro(s)
      expect(normalizar(navegador(s, icono(html)))).toBe(normalizar(html))
    }
  })

  it('el índice del buscador lleva el sello y la frase, nada privado', () => {
    const d = aDocumento(rosa)
    expect(d.socia).toBe(true)
    expect(d.especialidad).toBe(rosa.ficha.frase)
  })

  describe('texto de la tarjeta en la búsqueda', () => {
    const motor = crearMotor(
      (ejemplo as FichaGuardada[]).map((f) => aDocumento(aVista(f, 2026))),
      sinonimos
    )
    const marcas = (q: string) => motor.buscar(q).resaltar
    const doc = { especialidad: 'Trabajos a pedido', descripcion: 'Taller familiar', servicios: 'joyas, anillos' }

    it('muestra el campo donde está la coincidencia, con <mark>', () => {
      const html = fraseBusquedaHtml(doc, marcas('joyas'), resaltar)
      expect(html).toContain('<mark>joyas</mark>')
      expect(html).not.toContain('Trabajos a pedido')
    })

    it('si la coincidencia está en la descripción, muestra la descripción', () => {
      const html = fraseBusquedaHtml(doc, marcas('taller'), resaltar)
      expect(html).toBe('<mark>Taller</mark> familiar')
    })

    it('la frase gana si también coincide', () => {
      const html = fraseBusquedaHtml({ ...doc, especialidad: 'Joyas de plata' }, marcas('joyas'), resaltar)
      expect(html).toBe('<mark>Joyas</mark> de plata')
    })

    it('sin coincidencia, el primero que haya: frase, descripción o servicios', () => {
      expect(fraseBusquedaHtml(doc, [], resaltar)).toBe('Trabajos a pedido')
      expect(fraseBusquedaHtml({ ...doc, especialidad: '' }, [], resaltar)).toBe('Taller familiar')
      expect(fraseBusquedaHtml({ servicios: 'joyas, anillos' }, [], resaltar)).toBe('joyas, anillos')
      expect(fraseBusquedaHtml({ especialidad: '', descripcion: '', servicios: '' }, [], resaltar)).toBeUndefined()
    })

    it('escapa el texto', () => {
      expect(fraseBusquedaHtml({ servicios: 'Arte & <diseño>' }, [], resaltar)).toBe('Arte &amp; &lt;diseño&gt;')
    })
  })
})
