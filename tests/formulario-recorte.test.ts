import { describe, expect, it } from 'vitest'
import { acercar, alejar, mover, nitidez, recorteInicial, region } from '../src/lib/alta/formulario/recorte'

describe('recorte del logo', () => {
  it('arranca centrado con el lado corto entero', () => {
    expect(region(recorteInicial(1000, 500), 1000, 500)).toEqual({ sx: 250, sy: 0, lado: 500 })
  })

  it('acercado y movido a la izquierda nunca se sale de la imagen', () => {
    let r = acercar(acercar(recorteInicial(1000, 500), 1000, 500), 1000, 500)
    for (let i = 0; i < 10; i++) {
      r = mover(r, -1, 0, 1000, 500)
      const g = region(r, 1000, 500)
      expect(g.sx).toBeGreaterThanOrEqual(0)
      expect(g.sy).toBeGreaterThanOrEqual(0)
      expect(g.sy + g.lado).toBeLessThanOrEqual(500)
    }
    for (let i = 0; i < 10; i++) r = mover(r, -1, 0, 1000, 500)
    expect(region(r, 1000, 500).sx).toBe(0)
  })

  it('mover hacia abajo tampoco se sale', () => {
    let r = acercar(recorteInicial(1000, 500), 1000, 500)
    for (let i = 0; i < 20; i++) r = mover(r, 1, 1, 1000, 500)
    const g = region(r, 1000, 500)
    expect(g.sx + g.lado).toBeLessThanOrEqual(1000)
    expect(g.sy + g.lado).toBeLessThanOrEqual(500)
  })

  it('el zoom queda entre 1 y 4', () => {
    expect(alejar(recorteInicial(1000, 500), 1000, 500).zoom).toBe(1)
    let r = recorteInicial(1000, 500)
    for (let i = 0; i < 20; i++) r = acercar(r, 1000, 500)
    expect(r.zoom).toBe(4)
  })

  it('nitidez según el lado recortado', () => {
    expect(nitidez(400)).toBe('bien')
    expect(nitidez(399)).toBe('justa')
    expect(nitidez(199)).toBe('chica')
  })
})

describe('recorte de imágenes diminutas', () => {
  it('el lado nunca da 0, aunque la imagen tenga 1 px y el zoom esté al máximo', () => {
    let r = recorteInicial(1, 1)
    for (let i = 0; i < 20; i++) r = acercar(r, 1, 1)
    expect(region(r, 1, 1).lado).toBeGreaterThanOrEqual(1)
  })
})
