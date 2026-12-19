import { afterEach, describe, expect, it, vi } from 'vitest'
import { coloresDelDegrade, contrasteRgb, detectar, leerColor } from '../e2e/apoyo/contraste'
import { contraste, hexARgb } from '../src/lib/contraste'

// El detector del e2e lleva su propia copia de la fórmula (page.evaluate no importa módulos).
// Este test controla que la copia y src/lib/contraste.ts den lo mismo.
describe('detector de contraste del e2e', () => {
  const pares: [string, string][] = [
    ['#000000', '#FFFFFF'],
    ['#5B2EEA', '#FFFFFF'],
    ['#A48BFF', '#121022'],
    ['#8883A3', '#EEEDF5'],
    ['#2A2257', '#F2F0FA']
  ]

  for (const [a, b] of pares) {
    it(`${a} sobre ${b} da lo mismo que src/lib/contraste.ts`, () => {
      expect(contrasteRgb([...hexARgb(a)], [...hexARgb(b)])).toBeCloseTo(contraste(a, b), 10)
    })
  }

  it('lee los colores que devuelve getComputedStyle', () => {
    expect(leerColor('rgb(18, 16, 34)')).toEqual([18, 16, 34, 1])
    expect(leerColor('rgba(255, 255, 255, 0.8)')).toEqual([255, 255, 255, 0.8])
    expect(leerColor('rgb(255 255 255 / 80%)')).toEqual([255, 255, 255, 0.8])
    expect(leerColor('rgba(0, 0, 0, 0)')).toEqual([0, 0, 0, 0])
    expect(leerColor('transparent')).toEqual([0, 0, 0, 0])
    const mezcla = leerColor('color(srgb 0.5 0.25 1 / 0.3)')
    expect(mezcla).toEqual([127.5, 63.75, 255, 0.3])
    expect(leerColor('color(srgb 1 1 1)')).toEqual([255, 255, 255, 1])
    expect(leerColor('oklch(0.5 0.1 200)')).toBeNull()
  })
})

// DOM de mentira, lo justo para correr `detectar` en Node: cada nodo tiene su color, su fondo
// y su background-image calculados, y el texto va en el último de la cadena.
interface Estilo {
  color?: string
  backgroundColor?: string
  backgroundImage?: string
}

function pagina(cadena: Estilo[]) {
  class FalsoElemento {
    tagName = 'DIV'
    id = ''
    classList: string[] = []
    childNodes: { nodeType: number; textContent: string }[] = []
    textContent = ''
    parentElement: FalsoElemento | null = null
    constructor(public estilo: Estilo) {}
    closest() {
      return null
    }
    checkVisibility() {
      return true
    }
    getBoundingClientRect() {
      return { left: 0, top: 0, width: 100, height: 20 }
    }
    contains() {
      return false
    }
  }
  const nodos = cadena.map((e) => new FalsoElemento(e))
  nodos.forEach((n, i) => {
    n.parentElement = nodos[i - 1] ?? null
  })
  const texto = nodos[nodos.length - 1]
  texto.tagName = 'P'
  texto.textContent = 'Hola'
  texto.childNodes = [{ nodeType: 3, textContent: 'Hola' }]
  vi.stubGlobal('HTMLElement', FalsoElemento)
  vi.stubGlobal('Node', { TEXT_NODE: 3 })
  vi.stubGlobal('innerWidth', 360)
  vi.stubGlobal('innerHeight', 780)
  vi.stubGlobal('document', { body: { querySelectorAll: () => nodos }, elementsFromPoint: () => [] })
  vi.stubGlobal('getComputedStyle', (n: FalsoElemento) => ({
    color: n.estilo.color ?? 'rgb(0, 0, 0)',
    backgroundColor: n.estilo.backgroundColor ?? 'rgba(0, 0, 0, 0)',
    backgroundImage: n.estilo.backgroundImage ?? 'none',
    fontSize: '16px',
    fontWeight: '400'
  }))
  return detectar(contrasteRgb, leerColor, coloresDelDegrade)
}

describe('el detector mide el texto sobre degradés', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('saca los colores de un degradé y saltea solo las imágenes', () => {
    expect(coloresDelDegrade('linear-gradient(rgb(91, 46, 234) 0px, rgb(255, 255, 255) 6px)')).toEqual([
      'rgb(91, 46, 234)',
      'rgb(255, 255, 255)'
    ])
    expect(coloresDelDegrade('linear-gradient(160deg, rgb(22, 19, 43) 0%, color(srgb 0.2 0.1 0.5) 100%)')).toEqual([
      'rgb(22, 19, 43)',
      'color(srgb 0.2 0.1 0.5)'
    ])
    expect(coloresDelDegrade('none')).toEqual([])
    expect(coloresDelDegrade('url("trama.svg"), linear-gradient(red, blue)')).toBeNull()
  })

  it('marca texto claro sobre un degradé claro (no lo saltea)', () => {
    const problemas = pagina([
      { backgroundColor: 'rgb(18, 16, 34)' },
      { backgroundImage: 'linear-gradient(rgb(255, 255, 255), rgb(240, 240, 240))' },
      { color: 'rgb(238, 238, 238)' }
    ])
    expect(problemas).toHaveLength(1)
    expect(problemas[0].texto).toBe('Hola')
  })

  it('con un degradé de oscuro a claro, manda el color que da peor contraste', () => {
    const problemas = pagina([
      { backgroundImage: 'linear-gradient(rgb(18, 16, 34), rgb(250, 250, 250))', backgroundColor: 'rgb(18, 16, 34)' },
      { color: 'rgb(255, 255, 255)' }
    ])
    expect(problemas).toHaveLength(1)
    expect(problemas[0].fondo).toBe('#FAFAFA')
  })

  it('con un degradé que se ve bien en todos sus colores, no marca nada', () => {
    const problemas = pagina([
      { backgroundImage: 'linear-gradient(rgb(22, 19, 43), rgb(60, 40, 120))' },
      { color: 'rgb(255, 255, 255)' }
    ])
    expect(problemas).toEqual([])
  })

  it('un degradé con transparencia se compone sobre el fondo de abajo', () => {
    // El blanco al 22 % sobre el violeta profundo sigue oscuro: el texto blanco se lee.
    const bien = pagina([
      { backgroundColor: 'rgb(22, 19, 43)' },
      { backgroundImage: 'linear-gradient(rgba(255, 255, 255, 0.22), rgba(0, 0, 0, 0))' },
      { color: 'rgb(255, 255, 255)' }
    ])
    expect(bien).toEqual([])
  })

  it('saltea el texto sobre una imagen de fondo', () => {
    const problemas = pagina([{ backgroundImage: 'url("foto.jpg")' }, { color: 'rgb(255, 255, 255)' }])
    expect(problemas).toEqual([])
  })

  it('marca un degradé con un color que no sabe leer, en vez de saltearlo', () => {
    const problemas = pagina([
      { backgroundImage: 'linear-gradient(oklch(0.5 0.1 200), oklch(0.9 0.1 200))' },
      { color: 'rgb(255, 255, 255)' }
    ])
    expect(problemas).toHaveLength(1)
    expect(problemas[0].contraste).toBe(0)
  })
})
