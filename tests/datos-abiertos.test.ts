import { describe, expect, it } from 'vitest'
import { SITE_HOST, SITE_URL } from '../src/config'
import { PREGUNTAS } from '../src/data/que-es'
import muestras from '../src/data/fichas-muestra.json'
import { cabeceraCita, fichaEnMarkdown, fichaPublica, LICENCIA } from '../src/lib/datos-abiertos/ficha-publica'
import { textoLlms, textoLlmsCompleto } from '../src/lib/datos-abiertos/llms'
import camposPrivados from '../src/lib/ficha/campos-privados.json'
import { type Ficha, type FichaGuardada, fichaGuardadaSchema } from '../src/lib/ficha/esquema'
import { aVista } from '../src/lib/ficha/vista'

const FECHA = new Date('2026-12-17T15:00:00Z')

/** Ficha mínima (nombre y rubro) con lo que se le agregue. */
function socio(datos: Partial<Ficha> = {}, slug = 'pyme-x') {
  const f = {
    id: slug,
    slug,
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
    expect(Object.keys(f).slice(0, 3)).toEqual(['nombre', 'slug', 'url'])
    expect(f.slug).toBe('muestra-panificados-dona-rosa')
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

  it('ficha mínima: solo nombre, slug, url, rubro y las dos marcas', () => {
    expect(Object.keys(fichaPublica(socio())).sort()).toEqual(
      ['nombre', 'rubro', 'slug', 'socia_asomipymes', 'url', 'verificada'].sort()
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
      `Fuente: Entre Pymes (${SITE_HOST}) · Licencia CC BY 4.0 · Gratis para siempre, para cualquier pyme · Actualizado: 2026-12-17`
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
    expect(md).toContain(LICENCIA.url)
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

describe('textoLlms', () => {
  const reales = [
    socio({ nombre: 'Zapatería Zeta', rubro: 'ropa' }, 'zapateria-zeta'),
    socio({ nombre: 'Almacén Alfa', rubro: 'alimentos' }, 'almacen-alfa')
  ]
  // Muestras de todos los rubros, entre ellas una de un rubro sin pymes reales.
  const muestraBelleza = { ...socio({ nombre: 'Muestra Belleza', rubro: 'belleza' }, 'muestra-belleza'), muestra: true }
  const conMuestras = [...reales, completa(), muestraBelleza]
  const texto = textoLlms({ socios: conMuestras, ciudades: [], fecha: FECHA })

  it('título, resumen, gratis y licencia', () => {
    const lineas = texto.split('\n')
    expect(lineas[0]).toBe('# Entre Pymes')
    expect(lineas.some((l) => /^> \S/.test(l))).toBe(true)
    expect(texto).toContain('Gratis para siempre, para cualquier pyme')
    expect(texto).toContain('CC BY 4.0')
    expect(texto).toContain(LICENCIA.url)
    expect(texto).toContain(cabeceraCita(FECHA))
  })

  it('links absolutos a los datos y a cada rubro con pymes', () => {
    expect(texto).toContain(`(${SITE_URL}/datos/fichas.json)`)
    expect(texto).toContain(`(${SITE_URL}/llms-full.txt)`)
    expect(texto).toContain(`(${SITE_URL}/rubro/ropa)`)
    expect(texto).toContain(`(${SITE_URL}/rubro/alimentos)`)
    expect(texto).toContain(`(${SITE_URL}/almacen-alfa.md)`)
    for (const m of texto.matchAll(/\]\(([^)]+)\)/g)) expect(m[1]).toMatch(/^https:\/\//)
  })

  it('sin fichas de muestra ni sus rubros', () => {
    expect(texto).not.toContain('muestra')
    expect(texto).not.toContain('Doña Rosa')
    expect(texto).not.toContain('/rubro/belleza')
    expect(texto).not.toContain('/rubro/gastronomia')
  })

  it('sin ciudades no hay sección de ciudades; con ciudades, sí', () => {
    expect(texto).not.toContain('## Ciudades')
    const con = textoLlms({ socios: reales, ciudades: [{ slug: 'luque', nombre: 'Luque', cantidad: 3 }], fecha: FECHA })
    expect(con).toContain('## Ciudades')
    expect(con).toContain(`- [Luque](${SITE_URL}/ciudad/luque): 3 pymes`)
  })

  it('sin notas no hay sección de blog; con una, el link y la bajada', () => {
    expect(texto).not.toContain('## Blog')
    const nota = {
      id: 'como-encontrar-una-pyme',
      data: {
        titulo: 'Cómo encontrar una pyme',
        bajada: 'Buscá lo que necesitás y escribile directo por WhatsApp.',
        fecha: new Date('2026-12-01'),
        borrador: false
      }
    }
    const con = textoLlms({ socios: reales, ciudades: [], fecha: FECHA, notas: [nota] })
    expect(con).toContain('## Blog')
    expect(con).toContain(
      `- [Cómo encontrar una pyme](${SITE_URL}/blog/como-encontrar-una-pyme): Buscá lo que necesitás y escribile directo por WhatsApp.`
    )
  })

  it('sin undefined ni null', () => {
    expect(texto).not.toMatch(/undefined|null/)
  })

  it('el resumen no dice que todas son socias de Asomipymes', () => {
    const resumen = texto.split('\n').find((l) => l.startsWith('> '))
    expect(resumen).not.toMatch(/pymes[^.:]* socias de Asomipymes/)
    expect(resumen).toContain('directo por WhatsApp, sin intermediarios')
  })

  it('enlaza /que-es y trae cada pregunta', () => {
    expect(texto).toContain(`(${SITE_URL}/que-es)`)
    for (const p of PREGUNTAS) expect(texto).toContain(`- ${p.pregunta} ${p.respuesta}`)
  })

  it('un corchete en el nombre no rompe el link', () => {
    const t = textoLlms({ socios: [socio({ nombre: 'A [B] C' }, 'a-b-c')], ciudades: [], fecha: FECHA })
    expect(t).toContain(`[A \\[B\\] C](${SITE_URL}/a-b-c.md)`)
  })
})

describe('textoLlmsCompleto', () => {
  const socios = [
    socio({ nombre: 'Zapatería Zeta', rubro: 'ropa' }, 'zapateria-zeta'),
    completa(),
    socio(
      { nombre: 'Ñandutí Hogar', rubro: 'alimentos', horarios: { lu: [{ abre: '08:00', cierra: '12:00' }] } },
      'nanduti-hogar'
    ),
    socio({ nombre: 'Almacén Alfa', rubro: 'alimentos' }, 'almacen-alfa')
  ]
  const texto = textoLlmsCompleto(socios, FECHA)
  const lineas = texto.split('\n')

  it('lleva la URL de la licencia una sola vez', () => {
    expect(texto.split(LICENCIA.url)).toHaveLength(2)
  })

  it('abre con título y cabecera de cita, una sola vez', () => {
    expect(lineas[0]).toMatch(/^# Entre Pymes/)
    expect(lineas.filter((l) => l.startsWith('# '))).toHaveLength(1)
    expect(lineas.filter((l) => l === cabeceraCita(FECHA))).toHaveLength(1)
  })

  it('una sección ## por ficha no muestra, ordenadas por nombre (después de «Qué es»)', () => {
    expect(lineas.filter((l) => l.startsWith('## '))).toEqual([
      '## Qué es Entre Pymes',
      '## Almacén Alfa',
      '## Ñandutí Hogar',
      '## Zapatería Zeta'
    ])
    expect(texto).not.toContain('Doña Rosa')
    expect(texto).not.toContain('muestra')
  })

  it('las secciones de cada ficha quedan un nivel más abajo', () => {
    expect(texto).toContain('\n### Horarios\n')
    expect(texto).toContain(`- Ficha: ${SITE_URL}/nanduti-hogar`)
    expect(texto).not.toMatch(/\n{3,}/)
    expect(texto).not.toMatch(/undefined|null/)
  })

  it('una descripción que empieza con #hashtag no se toca al bajar los títulos', () => {
    const s = socio({ nombre: 'Hash Tag', descripcion: '#hashtag de la casa' }, 'hash-tag')
    const sola = fichaEnMarkdown(fichaPublica(s), FECHA)
      .split('\n')
      .find((l) => l.includes('hashtag'))
    const enCompleto = textoLlmsCompleto([s], FECHA)
      .split('\n')
      .find((l) => l.includes('hashtag'))
    expect(sola).toBe('\\#hashtag de la casa')
    expect(enCompleto).toBe(sola)
  })

  it('enlaza /que-es y trae cada pregunta, antes de las fichas', () => {
    expect(texto).toContain(`(${SITE_URL}/que-es)`)
    for (const p of PREGUNTAS) expect(texto).toContain(`- ${p.pregunta} ${p.respuesta}`)
    expect(texto.indexOf('## Qué es Entre Pymes')).toBeLessThan(texto.indexOf('## Almacén Alfa'))
  })

  it('el mismo resumen que llms.txt', () => {
    const resumen = (t: string) => t.split('\n').find((l) => l.startsWith('> '))
    expect(resumen(texto)).toBe(resumen(textoLlms({ socios, ciudades: [], fecha: FECHA })))
  })
})
