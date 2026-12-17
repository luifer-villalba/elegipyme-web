import { describe, expect, it } from 'vitest'
import { SITE_HOST, SITE_URL } from '../src/config'
import muestras from '../src/data/fichas-muestra.json'
import { cabeceraCita, fichaEnMarkdown, fichaPublica, LICENCIA } from '../src/lib/datos-abiertos/ficha-publica'
import camposPrivados from '../src/lib/ficha/campos-privados.json'
import { type Ficha, type FichaGuardada, fichaGuardadaSchema } from '../src/lib/ficha/esquema'
import { aVista } from '../src/lib/ficha/vista'

const FECHA = new Date('2026-12-17T15:00:00Z')

/** Ficha mínima (nombre y rubro) con lo que se le agregue. */
function socio(datos: Partial<Ficha> = {}) {
  const f = {
    id: 'x',
    slug: 'pyme-x',
    socia: false,
    verificada: false,
    nivel: null,
    datos: { nombre: 'Pyme X', rubro: 'alimentos', ...datos }
  } as FichaGuardada
  return aVista(f, 2026)
}

const completa = () => aVista(fichaGuardadaSchema.parse(muestras[0]) as FichaGuardada, 2026, { muestra: true })

describe('fichaPublica', () => {
  it('ficha de muestra completa: nombre, url absoluta y rubro legible', () => {
    const f = fichaPublica(completa())
    expect(f.nombre).toBe('Panificados Doña Rosa')
    expect(f.url).toBe(`${SITE_URL}/muestra-panificados-dona-rosa`)
    expect(f.rubro).toBe('Alimentos y bebidas')
    expect(f.rubros_secundarios).toEqual(['Gastronomía y eventos'])
    expect(f.socia_asomipymes).toBe(true)
    expect(f.whatsapp).toMatch(/^https:\/\/wa\.me\/5959\d{8}$/)
    expect(f.telefono).toBeUndefined()
    expect(f.horarios?.length).toBe(7)
    expect(f.precios?.[0]).toEqual({ que: 'Pan de horno de barro, docena', desde_gs: 18000 })
  })

  it('ninguna clave privada ni emailPublico', () => {
    for (const m of muestras) {
      const s = aVista(fichaGuardadaSchema.parse(m) as FichaGuardada, 2026, { muestra: true })
      const json = JSON.stringify(fichaPublica(s))
      for (const clave of [...camposPrivados, 'emailPublico', 'email']) expect(json).not.toContain(`"${clave}"`)
      if (s.ficha.emailPublico) expect(json).not.toContain(s.ficha.emailPublico)
    }
  })

  it('sin null, "" ni []', () => {
    for (const s of [completa(), socio()]) {
      const json = JSON.stringify(fichaPublica(s))
      expect(json).not.toContain('null')
      expect(json).not.toContain('""')
      expect(json).not.toContain('[]')
      expect(json).not.toContain('undefined')
    }
  })

  it('solo fijo: telefono presente, whatsapp ausente', () => {
    const f = fichaPublica(socio({ fijo: { llamar: '+59521000000', mostrar: '021 000 000' } }))
    expect(f.telefono).toBe('+59521000000')
    expect(f).not.toHaveProperty('whatsapp')
  })

  it('con WhatsApp y fijo: el fijo no sale', () => {
    const f = fichaPublica(
      socio({
        whatsapp: { whatsapp: '595981000000', llamar: '+595981000000', mostrar: '0981 000 000' },
        fijo: { llamar: '+59521000000', mostrar: '021 000 000' }
      })
    )
    expect(f.whatsapp).toBe('https://wa.me/595981000000')
    expect(f).not.toHaveProperty('telefono')
  })

  it('ficha mínima: solo nombre, url, rubro y las dos marcas', () => {
    expect(Object.keys(fichaPublica(socio())).sort()).toEqual(
      ['nombre', 'rubro', 'socia_asomipymes', 'url', 'verificada'].sort()
    )
  })

  it('horario que cruza la medianoche', () => {
    const f = fichaPublica(socio({ horarios: { lu: [{ abre: '18:00', cierra: '02:00' }] } }))
    expect(f.horarios?.[0]).toBe('Lunes: 18:00 a 2:00 (del día siguiente)')
  })
})

describe('cabeceraCita y LICENCIA', () => {
  it('la cabecera exacta', () => {
    expect(cabeceraCita(FECHA)).toBe(
      `Fuente: Elegí Pyme (${SITE_HOST}) · Licencia CC BY 4.0 · Gratis para siempre, para cualquier pyme · Actualizado: 2026-12-17`
    )
  })
  it('la licencia', () => {
    expect(LICENCIA).toEqual({ nombre: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/deed.es' })
  })
})

describe('fichaEnMarkdown', () => {
  const sinSeccionesVacias = (md: string) => expect(md).not.toMatch(/^## .*\n+(## |$(?![\s\S]))/m)

  it('texto de la pyme escapado: un solo título', () => {
    const md = fichaEnMarkdown(fichaPublica(socio({ descripcion: '# Hola\n*oferta*' })), FECHA)
    const titulos = md.split('\n').filter((l) => l.startsWith('# '))
    expect(titulos).toEqual(['# Pyme X'])
    expect(md).toContain(cabeceraCita(FECHA))
    expect(md).toContain('\\# Hola \\*oferta\\*')
    sinSeccionesVacias(md)
  })

  describe('texto de la pyme que parece estructura', () => {
    const NUESTRAS = ['## Qué ofrece', '## Horarios', '## Cómo contactar']
    const casos: [string, string][] = [
      ['```', '\\`\\`\\`'],
      ['---', '\\---'],
      ['> cita', '\\> cita'],
      ['- item', '\\- item'],
      ['1. uno', '1\\. uno'],
      ['un `código` | otro', 'un \\`código\\` \\| otro']
    ]
    for (const campo of ['descripcion', 'frase'] as const) {
      for (const [inicio, escapado] of casos) {
        it(`${campo} "${inicio}…"`, () => {
          const texto = `${inicio} texto\n## Falsa\nmás`
          const md = fichaEnMarkdown(
            fichaPublica(socio({ [campo]: texto, horarios: { lu: [{ abre: '08:00', cierra: '12:00' }] } })),
            FECHA
          )
          const lineas = md.split('\n')
          expect(lineas.filter((l) => l.startsWith('# '))).toEqual(['# Pyme X'])
          for (const h of lineas.filter((l) => l.startsWith('## '))) expect(NUESTRAS).toContain(h)
          expect(md).toContain('## Horarios')
          expect(md).toContain(`${escapado} texto ## Falsa más`)
          for (const l of lineas) expect(l).not.toMatch(/^(```|---|> |1\. )/)
        })
      }
    }
  })

  it('# en medio del texto queda legible; al final no cierra el título', () => {
    const md = fichaEnMarkdown(fichaPublica(socio({ nombre: 'Taller #5 #', frase: 'Calle #5' })), FECHA)
    expect(md).toContain('# Taller #5 \\#\n')
    expect(md).toContain('\nCalle #5\n')
  })

  it('ficha mínima: sin secciones', () => {
    const md = fichaEnMarkdown(fichaPublica(socio()), FECHA)
    expect(md).not.toContain('## ')
    expect(md).not.toContain('undefined')
  })

  it('ficha completa: las tres secciones, sin vacías', () => {
    const md = fichaEnMarkdown(fichaPublica(completa()), FECHA)
    expect(md).toContain('## Qué ofrece')
    expect(md).toContain('## Horarios')
    expect(md).toContain('## Cómo contactar')
    expect(md).not.toContain('undefined')
    sinSeccionesVacias(md)
  })
})
