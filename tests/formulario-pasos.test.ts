import { describe, expect, it } from 'vitest'
import { armarFicha, armarPrivado, borradorVacio, fichaConDatos } from '../src/lib/alta/formulario/borrador'
import { PASOS, CAMPOS_POR_PASO, erroresDelPaso, pasoDelCampo } from '../src/lib/alta/formulario/pasos'
import { parsearTelefono } from '../src/lib/ficha/limpieza'
import { privadoValido } from './apoyo/solicitud'

const sinImagenes = { logo: false, fotos: 0 }
const campos = (paso: number, b = borradorVacio(), img = sinImagenes) =>
  erroresDelPaso(paso, b, img).map((e) => e.campo)

describe('pasos del formulario', () => {
  it('define seis pasos con sus campos', () => {
    expect(PASOS.map((p) => p.numero)).toEqual([1, 2, 3, 4, 5, 6])
    expect(CAMPOS_POR_PASO[3]).toEqual(['logo', 'fotos'])
  })

  it('el paso 1 vacío pide nombre y frase, pero no productos', () => {
    const c = campos(1)
    expect(c).toContain('nombre')
    expect(c).toContain('frase')
    expect(c).not.toContain('productos')
  })

  it('los mensajes de un paso vacío están en castellano, nunca los de Zod', () => {
    for (const paso of [1, 2, 4, 5, 6]) {
      for (const e of erroresDelPaso(paso, borradorVacio(), sinImagenes)) {
        expect(e.mensaje, `${paso} ${e.campo}`).not.toMatch(/Invalid|expected|Too small|Required/)
      }
    }
    const [nombre, rubro] = erroresDelPaso(1, borradorVacio(), sinImagenes)
    expect(nombre).toEqual({ campo: 'nombre', mensaje: 'Escribí el nombre de tu pyme.' })
    expect(rubro).toEqual({ campo: 'rubro', mensaje: 'Elegí un rubro de la lista.' })
  })

  it('el paso 6 vacío dice qué falta en cada dato, no un mensaje genérico', () => {
    const errores = Object.fromEntries(erroresDelPaso(6, borradorVacio(), sinImagenes).map((e) => [e.campo, e.mensaje]))
    expect(errores.contactoNombre).toBe('Escribí tu nombre y apellido.')
    expect(errores.contactoCargo).toBe('Elegí qué sos en el negocio.')
    expect(errores.esSocia).toBe('Elegí si tu pyme es socia de Asomipymes.')
    expect(errores.aceptaDatosReales).toBe('Marcá la casilla para seguir.')
    expect(errores.aceptaPublicacion).toBe('Marcá la casilla para seguir.')
  })

  it('el paso 1 completo no tiene errores', () => {
    const b = borradorVacio()
    b.ficha = { nombre: 'Panadería Don Luis', rubro: 'alimentos', frase: 'Pan casero para almacenes' }
    expect(erroresDelPaso(1, b, sinImagenes)).toEqual([])
  })

  it('el paso 3 pide el logo hasta que se sube', () => {
    expect(erroresDelPaso(3, borradorVacio(), sinImagenes)).toEqual([
      { campo: 'logo', mensaje: 'Subí el logo de tu pyme.' }
    ])
    expect(erroresDelPaso(3, borradorVacio(), { logo: true, fotos: 0 })).toEqual([])
  })

  it('armarFicha no deja vacíos', () => {
    const b = borradorVacio()
    b.ficha = { nombre: 'X', barrio: '', busca: [] }
    const f = armarFicha(b, sinImagenes)
    expect(f).not.toHaveProperty('barrio')
    expect(f).not.toHaveProperty('busca')
    expect(f).not.toHaveProperty('logo')
    expect(armarFicha(b, { logo: true, fotos: 2 })).toHaveProperty('logo')
  })

  it('el paso 6 convierte el documento en ruc', () => {
    const b = borradorVacio()
    b.privado = { ...privadoValido(), cedula: undefined, documento: '80012345-6' }
    expect(campos(6, b)).not.toContain('documento')
    const p = armarPrivado(b)
    expect(p.ruc).toBe('80012345-6')
    expect(p).not.toHaveProperty('cedula')
  })

  it('un documento ilegible da un solo error en documento', () => {
    const b = borradorVacio()
    b.privado = { ...privadoValido(), cedula: undefined, documento: 'abc' }
    const e = erroresDelPaso(6, b, sinImagenes).filter((x) => x.campo === 'documento')
    expect(e).toHaveLength(1)
    expect(e[0].mensaje).toContain('RUC')
  })

  it('el paso 6 sin documento lo pide una sola vez', () => {
    const b = borradorVacio()
    b.privado = { ...privadoValido(), cedula: undefined, ruc: undefined }
    expect(erroresDelPaso(6, b, sinImagenes)).toEqual([
      { campo: 'documento', mensaje: 'Escribí el RUC o la cédula de quien firma.' }
    ])
  })

  it('mismoWhatsapp copia el whatsapp de la ficha', () => {
    const w = parsearTelefono('0981 234 567')
    if (!w) throw new Error('teléfono inválido')
    const b = borradorVacio()
    b.ficha = { whatsapp: w }
    b.privado = { mismoWhatsapp: true }
    expect(armarPrivado(b).contactoWhatsapp).toBe(w)
  })

  it('un borrador nuevo arranca con "Sí, doy factura"', () => {
    expect(borradorVacio().ficha.factura).toBe(true)
  })

  it('el "Sí" que viene marcado no cuenta como dato escrito', () => {
    expect(fichaConDatos(borradorVacio().ficha)).toBe(false)
    expect(fichaConDatos({ factura: false })).toBe(true)
    expect(fichaConDatos({ factura: true, nombre: 'X' })).toBe(true)
  })

  it('el paso 6 pide el motivo si dice que no da factura', () => {
    const b = borradorVacio()
    b.ficha = { factura: false }
    b.privado = { ...privadoValido(), documento: '1234567' }
    expect(erroresDelPaso(6, b, sinImagenes)).toEqual([
      { campo: 'motivoSinFactura', mensaje: 'Contanos por qué no das factura.' }
    ])
    b.privado = { ...privadoValido(), documento: '1234567', motivoSinFactura: 'Recién empiezo y no tengo timbrado.' }
    expect(erroresDelPaso(6, b, sinImagenes)).toEqual([])
    expect(armarPrivado(b).motivoSinFactura).toBe('Recién empiezo y no tengo timbrado.')
  })

  it('con "Sí" no pide el motivo y armarPrivado lo descarta', () => {
    const b = borradorVacio()
    b.privado = { ...privadoValido(), motivoSinFactura: 'Algo que escribió antes de cambiar.' }
    expect(campos(6, b)).not.toContain('motivoSinFactura')
    expect(armarPrivado(b)).not.toHaveProperty('motivoSinFactura')
  })

  it('pasoDelCampo ubica cada campo', () => {
    expect(pasoDelCampo('motivoSinFactura')).toBe(6)
    expect(pasoDelCampo('fotos.2')).toBe(3)
    expect(pasoDelCampo('ruc')).toBe(6)
    expect(pasoDelCampo('nada')).toBeUndefined()
  })
})
