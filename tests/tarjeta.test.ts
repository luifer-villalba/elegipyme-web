import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { beforeAll, describe, expect, it } from 'vitest'
import TarjetaSocio from '../src/components/TarjetaSocio.astro'
import { MENSAJE_WHATSAPP } from '../src/config'
import ejemplo from '../src/data/fichas-ejemplo.json'
import muestra from '../src/data/fichas-muestra.json'
import { aDocumento } from '../src/lib/busqueda/documento'
import { type FichaGuardada, fichaGuardadaSchema } from '../src/lib/ficha/esquema'
import { aVista, type Socio } from '../src/lib/ficha/vista'
import { claseAvatar } from '../src/lib/presentacion'
import { rubroPorSlug } from '../src/data/rubros'
import { ICONOS } from '../src/components/iconos'
import { contenidoTarjeta } from '../src/lib/tarjeta'
import { iniciales } from '../src/lib/texto'
import { fraseBusquedaHtml, tarjetaHtml } from '../src/islands/tarjeta-html'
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

/** La tarjeta de Astro sin el <script> del "abierto ahora", que no es parte del marcado. */
const astro = async (socio: Socio) =>
  (await container.renderToString(TarjetaSocio, { props: { socio, origen: 'inicio' } })).replace(
    /<script\b.*?<\/script>/gs,
    ''
  )

/** La tarjeta del navegador con los mismos datos que le llegan a la isla (los del índice o la lista al azar). */
function navegador(s: Socio, iconoWa = ''): string {
  const rubroNombre = rubroPorSlug(s.rubro).nombre
  return tarjetaHtml(
    {
      slug: s.slug,
      nombre: s.nombre,
      rubro: s.rubro,
      rubroNombre,
      contenido: contenidoTarjeta({ ...s, rubroNombre }),
      portada: s.foto,
      whatsapp: s.telefono?.whatsapp,
      logo: s.logo,
      iniciales: iniciales(s.nombre),
      avatar: claseAvatar(s.slug),
      socia: s.socia
    },
    { iconoWa, mensaje: MENSAJE_WHATSAPP, origen: 'inicio' }
  )
}

const deEjemplo = (nombre: RegExp) => {
  const f = (ejemplo as { datos: { nombre: string } }[]).find((x) => nombre.test(x.datos.nombre))
  if (!f) throw new Error(`No hay ficha de ejemplo ${nombre}`)
  return aSocio(f)
}

describe('tarjeta de socio', () => {
  const rosa = aSocio(muestra[0], true)
  const benitez = aSocio(muestra[1], true)
  const todas = [
    ...muestra.map((m) => aSocio(m, true)),
    deEjemplo(/zardus/i),
    deEjemplo(/lpsoft/i),
    deEjemplo(/potencial humano/i)
  ]

  it('muestra logo, nombre, frase, rubro y el sello de socia', async () => {
    const html = await astro(rosa)
    expect(html).toContain('src="/muestra/panificados-dona-rosa-logo.svg"')
    expect(html).toContain('Panificados Doña Rosa')
    expect(html).toContain('Pan de horno de barro, tortas y bocaditos')
    expect(html).toContain(rubroPorSlug(rosa.rubro).nombre)
    expect(html).toContain('Socio Asomipymes')
    expect(html).toContain('Ver ficha')
    expect(html).toContain('wa.me/595981000001')
  })

  it('lleva el color de su rubro y la franja con su ícono y su nombre', async () => {
    const html = await astro(rosa)
    const rubro = rubroPorSlug(rosa.rubro)
    expect(html).toContain(`rubro-${rosa.rubro}`)
    expect(html).toContain('tarjeta-franja')
    const franja = html.slice(html.indexOf('tarjeta-rubro'), html.indexOf('logo-montado'))
    expect(franja).toContain(rubro.icono)
    expect(franja).toContain(`<span>${rubro.nombre}</span>`)
    expect(html).toContain('logo-montado')
  })

  it('sin socia no hay sello', async () => {
    expect(await astro(benitez)).not.toContain('Socio Asomipymes')
  })

  it('el nombre es el único link a la ficha, estirado a toda la tarjeta', async () => {
    for (const s of todas) {
      const html = await astro(s)
      const links = html.match(new RegExp(`<a href="/${s.slug}"[^>]*>`, 'g')) ?? []
      expect(links).toHaveLength(1)
      expect(links[0]).toContain('class="tarjeta-enlace"')
    }
  })

  it('WhatsApp redondo con su aria-label; sin WhatsApp, nada de wa.me', async () => {
    const html = await astro(rosa)
    expect(html).toMatch(
      new RegExp(
        `<a [^>]*class="tarjeta-wa"[^>]*aria-label="Escribile por WhatsApp a ${rosa.nombre}"[^>]*data-evento="whatsapp"`
      )
    )
    const base = fichaGuardadaSchema.parse(ejemplo[0])
    const sinWa = aSocio({ ...base, datos: { ...base.datos, whatsapp: undefined } })
    expect(await astro(sinWa)).not.toContain('wa.me')
  })

  it('frase en 2 líneas, descripción en 3', async () => {
    const html = await astro(rosa)
    expect(html).toMatch(/<p class="recorte-2[^"]*">Pan de horno de barro/)
    if (rosa.descripcion && rosa.descripcion !== rosa.especialidad) expect(html).toContain('<p class="recorte-3')
  })

  it('la línea de abierto sale oculta, con sus horarios, hasta que la isla la llena', () => {
    const conHorario = todas.find((s) => s.ficha.horarios)
    if (!conHorario) throw new Error('Ninguna ficha de prueba tiene horarios')
    const html = navegador(conHorario)
    const li = html.match(/<li[^>]*data-ahora[^>]*>/)?.[0] ?? ''
    expect(li).toContain('hidden')
    expect(li).toContain('data-horarios="{&quot;')
  })

  it('el pie dice "Ver ficha" con la flecha', async () => {
    const html = await astro(rosa)
    expect(html).toContain(`Ver ficha<svg`)
    expect(html).toContain(ICONOS.flecha)
  })

  it('sin logo, frase, descripción, productos ni WhatsApp: sin párrafos ni listas vacías', async () => {
    const base = fichaGuardadaSchema.parse(ejemplo[0])
    const pelada = aSocio({
      ...base,
      socia: false,
      datos: {
        ...base.datos,
        logo: undefined,
        frase: undefined,
        descripcion: undefined,
        whatsapp: undefined,
        productos: undefined
      }
    })
    const html = await astro(pelada)
    expect(html).not.toContain('<img')
    expect(html).not.toContain('recorte-')
    expect(html).not.toContain('tarjeta-wa')
    expect(html).not.toContain('chip-producto')
    expect(html).toContain(iniciales(pelada.nombre))
    expect(html).not.toMatch(/<(p|ul)[^>]*>\s*<\/(p|ul)>/)
  })

  it('nunca dice "undefined"', async () => {
    for (const s of todas) {
      expect(await astro(s)).not.toContain('undefined')
      expect(navegador(s)).not.toContain('undefined')
    }
  })

  it('la del navegador da el mismo HTML que la de Astro', async () => {
    for (const s of todas) {
      const html = await astro(s)
      expect(normalizar(navegador(s, ''))).toBe(normalizar(html))
    }
  })

  it('el índice del buscador lleva el sello, la frase y lo de la tarjeta, nada privado', () => {
    const d = aDocumento(rosa)
    expect(d.socia).toBe(true)
    expect(d.especialidad).toBe(rosa.ficha.frase)
    const c = contenidoTarjeta({ ...rosa, rubroNombre: rubroPorSlug(rosa.rubro).nombre })
    expect(d.productos).toEqual(c.productos)
    expect(d.lineas).toEqual(c.lineas)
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
