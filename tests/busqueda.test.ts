import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import sinonimos from '../src/data/sinonimos.json'
import { aDocumento } from '../src/lib/busqueda/documento'
import { crearMotor, resaltar } from '../src/lib/busqueda/motor'
import { CSV_EJEMPLO } from '../src/lib/cargar'
import { parsearCsv } from '../src/lib/csv'
import { cargarFilas } from '../src/lib/socio'

const { socios } = cargarFilas(parsearCsv(readFileSync(CSV_EJEMPLO, 'utf8')))
const motor = crearMotor(socios.map(aDocumento), sinonimos)

const nombres = (q: string) => motor.buscar(q).resultados.map((h) => motor.documento(h.id)?.nombre)

describe('criterios de aceptación', () => {
  it('"joyas" devuelve Ronmariel Joyas, Rincón de Paz y La Victoria Tienda (por bijouterie)', () => {
    const r = nombres('joyas')
    expect(r).toContain('Ronmariel Joyas')
    expect(r).toContain('Rincon de Paz')
    expect(r).toContain('La Victoria Tienda.')
  })

  it('"aro" no devuelve Miel de Abeja Aromita', () => {
    expect(nombres('aro')).not.toContain('Miel de Abeja Aromita')
  })

  it('"plata" no devuelve LPSoft', () => {
    expect(nombres('plata')).not.toContain('LPSoft SA')
  })

  it('"jollas" sugiere "joyas"', () => {
    const r = motor.buscar('jollas')
    expect(r.sugerencias).toContain('joyas')
    expect(r.correccion).toBe('joyas')
    expect(r.resultados.length).toBeGreaterThan(0)
  })
})

describe('normalización y palabras vacías', () => {
  it('ignora tildes y mayúsculas', () => {
    expect(nombres('PANADERÍA')).toEqual(nombres('panaderia'))
  })

  it('ignora "busco", "necesito", "empresa" y "venden"', () => {
    expect(nombres('busco empresa que venden joyas')).toEqual(nombres('joyas'))
    expect(nombres('necesito un abogado')).toEqual(nombres('abogado'))
  })

  it('una búsqueda solo de palabras vacías no rompe', () => {
    expect(() => motor.buscar('de la')).not.toThrow()
  })
})

describe('palabra completa o inicio de palabra', () => {
  it('inicio de palabra con 4 letras o más: "impresion" encuentra "impresiones"', () => {
    const r = motor.buscar('impresion')
    expect(r.resultados.length).toBeGreaterThan(0)
  })

  it('con menos de 4 letras solo palabra completa', () => {
    const r = motor.buscar('aro')
    expect(r.resaltar).not.toContain('arom')
  })
})

describe('sinónimos', () => {
  it('"imprenta" encuentra gráficas', () => {
    const r = nombres('imprenta')
    expect(r).toContain('Printing Servicios Gráficos')
    expect(r).toContain('Jojot Industria Grafica')
  })

  it('"pan" encuentra panaderías', () => {
    expect(nombres('pan')).toContain('Panadería Asunción')
  })

  it('"abogado" encuentra asesoría legal (frase) y jurídico', () => {
    const r = nombres('abogado')
    expect(r).toContain('Roca Samaniego Abogados')
    expect(r).toContain('LegalCorPy (Soluciones Corporativas Paraguay S.R.L.)')
  })

  it('"contador" encuentra contabilidad', () => {
    expect(motor.buscar('contador').resultados.length + motor.buscar('contador').relacionados.length).toBeGreaterThan(0)
  })

  it('relacionados no repiten resultados', () => {
    const r = motor.buscar('joyas')
    const ids = new Set(r.resultados.map((h) => h.id))
    expect(r.relacionados.every((h) => !ids.has(h.id))).toBe(true)
  })
})

describe('pesos', () => {
  it('el nombre pesa más que la descripción', () => {
    const r = nombres('joyas')
    expect(r[0]).toBe('Ronmariel Joyas')
  })
})

describe('resaltado', () => {
  it('marca la palabra que coincide, sin tocar el texto', () => {
    const r = motor.buscar('joyas')
    const tramos = resaltar('Venta de Joyas y relojes', r.resaltar)
    expect(tramos.filter((t) => t.marcado).map((t) => t.texto)).toEqual(['Joyas'])
    expect(tramos.map((t) => t.texto).join('')).toBe('Venta de Joyas y relojes')
  })
})

describe('palabras del diccionario', () => {
  it('"plomero" no se corrige aunque ningún socio la use', () => {
    const r = motor.buscar('plomero')
    expect(r.correccion).toBeUndefined()
    expect(r.sugerencias).toEqual([])
  })
})
