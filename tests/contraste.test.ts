import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { RUBROS } from '../src/data/rubros'
import { componer, contraste, hexARgb, mezclarSrgb, type Rgb, rgbAHex } from '../src/lib/contraste'

/*
 * Contraste de los pares texto/fondo de los tokens, en claro y en oscuro.
 * No controla el diseño entero (eso lo hace e2e/oscuro.e2e.ts): solo que los
 * tokens, combinados como los usa el sitio, lleguen a WCAG AA.
 */

// Sin comentarios: el de arriba de tokens.css nombra el bloque oscuro.
const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '')

type Valor = { rgb: Rgb; alfa: number }
type Modo = 'claro' | 'oscuro'

/** Devuelve el cuerpo del primer bloque `{ … }` que empieza después de `marca`. */
function bloque(texto: string, marca: string): string {
  const inicio = texto.indexOf(marca)
  if (inicio < 0) throw new Error(`No encontré "${marca}" en tokens.css`)
  const abre = texto.indexOf('{', inicio)
  let nivel = 0
  for (let i = abre; i < texto.length; i++) {
    if (texto[i] === '{') nivel++
    if (texto[i] === '}') nivel--
    if (nivel === 0) return texto.slice(abre + 1, i)
  }
  throw new Error(`Bloque sin cerrar: "${marca}"`)
}

/** Lee las declaraciones `--color-*: valor;` de un bloque, sin resolver. */
function declaraciones(cuerpo: string): Record<string, string> {
  const salida: Record<string, string> = {}
  for (const m of cuerpo.matchAll(/--color-([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    if (m[1] === '*') continue
    salida[m[1]] = m[2].trim()
  }
  return salida
}

function aValor(texto: string, tabla: Record<string, string>, nombre: string): Valor {
  const ref = texto.match(/^var\(--color-([a-z0-9-]+)\)$/)
  if (ref) {
    const destino = tabla[ref[1]]
    if (!destino) throw new Error(`--color-${nombre} apunta a --color-${ref[1]}, que no existe`)
    return aValor(destino, tabla, ref[1])
  }
  if (texto.startsWith('#')) return { rgb: hexARgb(texto), alfa: 1 }
  const rgb = texto.match(/^rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*(?:\/\s*([\d.]+))?\s*\)$/)
  if (rgb) {
    return {
      rgb: [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])],
      alfa: rgb[4] === undefined ? 1 : Number(rgb[4])
    }
  }
  throw new Error(`No sé leer --color-${nombre}: ${texto}`)
}

function resolver(tabla: Record<string, string>): Record<string, Valor> {
  const salida: Record<string, Valor> = {}
  for (const [nombre, texto] of Object.entries(tabla)) {
    if (texto === 'initial') continue
    salida[nombre] = aValor(texto, tabla, nombre)
  }
  return salida
}

const crudoClaro = declaraciones(bloque(css, '@theme'))
const crudoOscuro = { ...crudoClaro, ...declaraciones(bloque(css, ':root[data-tema="oscuro"] {')) }
const tokens: Record<Modo, Record<string, Valor>> = {
  claro: resolver(crudoClaro),
  oscuro: resolver(crudoOscuro)
}
const MODOS: Modo[] = ['claro', 'oscuro']

function color(modo: Modo, nombre: string): Rgb {
  const v = tokens[modo][nombre]
  if (!v) throw new Error(`Falta --color-${nombre} en modo ${modo}`)
  if (v.alfa !== 1) throw new Error(`--color-${nombre} tiene transparencia: componelo antes`)
  return v.rgb
}

/** Devuelve el texto de cada par que no llega al mínimo. */
function fallas(pares: [string, string][], modo: Modo, minimo: number): string[] {
  const malas: string[] = []
  for (const [frente, fondo] of pares) {
    const c = contraste(color(modo, frente), color(modo, fondo))
    if (c < minimo) malas.push(`${frente} sobre ${fondo} (${modo}): ${c.toFixed(2)}:1, pide ${minimo}:1`)
  }
  return malas
}

const cruzar = (frentes: string[], fondos: string[]): [string, string][] =>
  frentes.flatMap((f) => fondos.map((b): [string, string] => [f, b]))

const PARES_TEXTO: [string, string][] = [
  ...cruzar(['texto', 'secundario', 'meta', 'accion-texto'], ['papel', 'superficie', 'gris', 'beige']),
  ...cruzar(['texto', 'accion-texto'], ['accion-claro']),
  ...cruzar(['blanco'], ['accion', 'accion-hover', 'whatsapp', 'whatsapp-hover', 'oliva', 'banda']),
  ...cruzar(['sobre-oscuro-suave', 'accion-sobre-oscuro'], ['banda']),
  ['sobre-oscuro-suave', 'linea-oscura'],
  ...cruzar(['tinta'], ['sol', 'menta', 'coral', 'resaltado']),
  ['sello', 'blanco']
]

const PARES_NO_TEXTO: [string, string][] = [
  // Borde de los campos (WCAG 1.4.11)
  ...cruzar(['borde-control'], ['papel', 'superficie', 'gris', 'beige']),
  // Anillo de foco
  ...cruzar(['accion-texto'], ['papel', 'superficie'])
]

describe('src/lib/contraste', () => {
  it('negro sobre blanco da 21:1', () => {
    expect(contraste('#000000', '#FFFFFF')).toBeCloseTo(21, 5)
  })

  it('la terracota de acción sobre blanco da 5,82:1', () => {
    expect(contraste('#AD4325', '#FFFFFF').toFixed(2)).toBe('5.82')
  })

  it('el orden de los colores no importa', () => {
    expect(contraste('#FFFFFF', '#AD4325')).toBe(contraste('#AD4325', '#FFFFFF'))
  })

  it('mezclarSrgb de blanco y negro al 50 % da #808080 (127,5 redondea para arriba, como Chrome)', () => {
    expect(rgbAHex(mezclarSrgb('#FFFFFF', '#000000', 0.5))).toBe('#808080')
  })

  it('componer blanco al 80 % sobre negro da #CCCCCC', () => {
    expect(rgbAHex(componer('#FFFFFF', 0.8, '#000000'))).toBe('#CCCCCC')
  })

  it('hexARgb lee la forma corta', () => {
    expect(hexARgb('#fff')).toEqual([255, 255, 255])
  })
})

describe('lectura de tokens.css', () => {
  it('encuentra el tema y el bloque oscuro', () => {
    expect(Object.keys(crudoClaro).length).toBeGreaterThan(20)
    expect(tokens.oscuro.papel.rgb).toEqual(hexARgb('#121022'))
    expect(tokens.claro.papel.rgb).toEqual(hexARgb('#F6F5FB'))
  })

  it('sobre-color resuelve a blanco en los dos modos', () => {
    for (const modo of MODOS) expect(color(modo, 'sobre-color')).toEqual(hexARgb('#FFFFFF'))
  })
})

describe.each(MODOS)('tokens en modo %s', (modo) => {
  it('el texto llega a 4,5:1 sobre su fondo', () => {
    expect(fallas(PARES_TEXTO, modo, 4.5)).toEqual([])
  })

  it('el borde de los campos y el anillo de foco llegan a 3:1', () => {
    expect(fallas(PARES_NO_TEXTO, modo, 3)).toEqual([])
  })

  it('el texto blanco sobre el color de cada rubro llega a 4,5:1', () => {
    const malas = RUBROS.filter((r) => contraste(color(modo, 'blanco'), r.color) < 4.5).map(
      (r) => `blanco sobre ${r.slug} ${r.color} (${modo}): ${contraste(color(modo, 'blanco'), r.color).toFixed(2)}:1`
    )
    expect(malas).toEqual([])
  })

  it('la tinta sobre el claro de cada rubro llega a 4,5:1 (marco del avatar)', () => {
    const malas = RUBROS.filter((r) => contraste(color(modo, 'tinta'), r.claro) < 4.5).map(
      (r) => `tinta sobre ${r.slug} ${r.claro} (${modo}): ${contraste(color(modo, 'tinta'), r.claro).toFixed(2)}:1`
    )
    expect(malas).toEqual([])
  })
})

describe('modo oscuro: mezclas y transparencias', () => {
  it('el texto sobre el rubro al 30 % con la superficie llega a 4,5:1', () => {
    const superficie = color('oscuro', 'superficie')
    const texto = color('oscuro', 'texto')
    const malas: string[] = []
    for (const r of RUBROS) {
      const fondo = mezclarSrgb(r.color, superficie, 0.3)
      const c = contraste(texto, fondo)
      if (c < 4.5) malas.push(`texto sobre ${r.slug} al 30 % ${rgbAHex(fondo)} (oscuro): ${c.toFixed(2)}:1`)
    }
    expect(malas).toEqual([])
  })
})

describe.each(MODOS)('cabecera de la ficha en modo %s: el velo sobre el fondo del rubro', (modo) => {
  // El velo va sobre .identidad, que tiene de fondo --rubro-suave: en claro el pastel del rubro
  // (r.claro) y en oscuro el rubro al 30 % sobre la superficie (ver global.css).
  it('el texto sobre el velo llega a 4,5:1 en cada rubro', () => {
    const velo = tokens[modo].velo
    const texto = color(modo, 'texto')
    const malas: string[] = []
    for (const r of RUBROS) {
      const suave = modo === 'oscuro' ? mezclarSrgb(r.color, color(modo, 'superficie'), 0.3) : hexARgb(r.claro)
      const fondo = componer(velo.rgb, velo.alfa, suave)
      const c = contraste(texto, fondo)
      if (c < 4.5) malas.push(`texto sobre velo y ${r.slug} ${rgbAHex(fondo)} (${modo}): ${c.toFixed(2)}:1`)
    }
    expect(malas).toEqual([])
  })
})

describe.each(MODOS)('hero del inicio en modo %s', (modo) => {
  // .hero: degradé de --color-hero-desde a --color-hero-hasta. Se mide en la punta más clara
  // (hero-desde), que es la peor para el texto blanco.
  const punta = () => color(modo, 'hero-desde')

  it('hero-desde es la punta más clara del degradé', () => {
    expect(contraste(color(modo, 'blanco'), punta())).toBeLessThan(
      contraste(color(modo, 'blanco'), color(modo, 'hero-hasta'))
    )
  })

  it('el texto blanco sobre la punta del degradé llega a 4,5:1', () => {
    const c = contraste(color(modo, 'blanco'), punta())
    expect(c, `blanco sobre ${rgbAHex(punta())} (${modo}): ${c.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5)
  })

  it('la terracota clara de los titulares (texto grande) sobre la punta llega a 3:1', () => {
    const c = contraste(color(modo, 'accion-sobre-oscuro'), punta())
    expect(c, `accion-sobre-oscuro sobre ${rgbAHex(punta())} (${modo}): ${c.toFixed(2)}:1`).toBeGreaterThanOrEqual(3)
  })

  it('el texto .suave (sobre-oscuro-suave: "Probá con", los pasos) sobre la punta llega a 4,5:1', () => {
    const c = contraste(color(modo, 'sobre-oscuro-suave'), punta())
    expect(c, `sobre-oscuro-suave sobre ${rgbAHex(punta())} (${modo}): ${c.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5)
  })

  it('el texto blanco de .chip-claro (blanco al 22 % al pasar el mouse) sobre la punta llega a 4,5:1', () => {
    const fondo = componer(color(modo, 'blanco'), 0.22, punta())
    const c = contraste(color(modo, 'blanco'), fondo)
    expect(c, `blanco sobre chip-claro ${rgbAHex(fondo)} (${modo}): ${c.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5)
  })
})

describe.each(MODOS)('botón secundario al pasar el mouse en modo %s', (modo) => {
  // .boton-secundario:hover (global.css): fondo terracota al 8 % sobre accion-claro y borde accion-texto.
  const fondo = () => mezclarSrgb(color(modo, 'accion'), color(modo, 'accion-claro'), 0.08)

  it('el texto accion-texto sobre el fondo del hover llega a 4,5:1', () => {
    const c = contraste(color(modo, 'accion-texto'), fondo())
    expect(c, `accion-texto sobre ${rgbAHex(fondo())} (${modo}): ${c.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5)
  })

  it('el borde del hover se distingue del fondo del botón: 3:1', () => {
    for (const base of [fondo(), color(modo, 'accion-claro')]) {
      const c = contraste(color(modo, 'accion-texto'), base)
      expect(c, `borde accion-texto sobre ${rgbAHex(base)} (${modo}): ${c.toFixed(2)}:1`).toBeGreaterThanOrEqual(3)
    }
  })
})

describe('el modo claro no cambia sin querer', () => {
  // Valores claros de los tokens que existían antes de la parte 9. Si cambiás
  // uno a propósito, cambialo acá también y anotalo en la spec.
  const CLAROS: Record<string, string> = {
    papel: '#F6F5FB',
    superficie: '#FFFFFF',
    gris: '#ECEAF5',
    beige: '#FFF6DB',
    texto: '#16132B',
    secundario: '#4B4766',
    meta: '#5E5A78',
    'sobre-oscuro-suave': '#B9B4D6',
    // Terracota en lugar del violeta (plan inicio B y terracota, T1): accion-sobre-oscuro,
    // accion, accion-hover, accion-claro y accion-texto. Antes: #A48BFF, #5B2EEA, #4820C9,
    // #E9E3FF y #5B2EEA.
    'accion-sobre-oscuro': '#F29A7E',
    'linea-oscura': '#2E2A4A',
    borde: '#E3E0F0',
    // Era #8C87A8 (2,87:1 sobre gris); se oscureció lo mínimo para 3:1 en la parte 9 T1.
    'borde-control': '#8883A3',
    accion: '#AD4325',
    'accion-hover': '#8F361D',
    'sobre-color': '#FFFFFF',
    whatsapp: '#0B7A43',
    'whatsapp-hover': '#096236',
    marca: '#E30613',
    sello: '#B0040E',
    'accion-claro': '#FBECE5',
    sol: '#FFC93C',
    coral: '#FF7A59',
    menta: '#3DDC97',
    rosa: '#D6246E',
    resaltado: '#FFE08A',
    oliva: '#0B7285',
    // Tokens nuevos de la parte 9: en claro valen lo mismo que lo que reemplazaron.
    banda: '#16132B',
    'accion-texto': '#AD4325',
    blanco: '#FFFFFF',
    tinta: '#16132B',
    // Degradé del hero (T1): igual en los dos modos.
    'hero-desde': '#5A2414',
    'hero-hasta': '#1E1512'
  }

  it('los valores claros son los de antes', () => {
    const distintos = Object.entries(CLAROS)
      .filter(([nombre, hex]) => rgbAHex(color('claro', nombre)) !== hex)
      .map(([nombre, hex]) => `${nombre}: era ${hex}, ahora ${rgbAHex(color('claro', nombre))}`)
    expect(distintos).toEqual([])
  })

  it('el velo claro sigue siendo blanco al 80 %', () => {
    const velo = tokens.claro.velo
    expect({ hex: rgbAHex(velo.rgb), alfa: velo.alfa }).toEqual({ hex: '#FFFFFF', alfa: 0.8 })
  })
})
