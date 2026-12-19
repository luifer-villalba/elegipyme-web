import type { Ficha, Privado } from '../../ficha/esquema'
import { leerDocumento } from './correcciones'

export interface Borrador {
  version: 1
  paso: number
  /** Nunca lleva `logo` ni `fotos`: las imágenes viven aparte. */
  ficha: Partial<Ficha>
  pies: string[]
  privado: Partial<Privado> & { documento?: string; mismoWhatsapp?: boolean }
  guardado?: string
}

export interface Imagenes {
  logo: boolean
  fotos: number
}

/** Un alta nueva arranca con "Sí, doy factura" marcado (D-046). */
export function borradorVacio(): Borrador {
  return { version: 1, paso: 1, ficha: { factura: true }, pies: [], privado: {} }
}

/** Si la pyme ya escribió algo: el "Sí" de factura que viene marcado no cuenta. */
export function fichaConDatos(ficha: Partial<Ficha>): boolean {
  return Object.keys(ficha).some((clave) => clave !== 'factura' || ficha.factura === false)
}

function vacio(v: unknown): boolean {
  if (v === undefined || v === null || v === '') return true
  if (Array.isArray(v)) return v.length === 0
  if (typeof v === 'object') return Object.keys(v as object).length === 0
  return false
}

function sinVacios(o: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => !vacio(v)))
}

export function armarFicha(b: Borrador, imagenes: Imagenes): Record<string, unknown> {
  const ficha: Record<string, unknown> = { ...b.ficha }
  if (imagenes.logo) ficha.logo = 'https://subida.invalid/logo'
  if (imagenes.fotos > 0) {
    ficha.fotos = Array.from({ length: imagenes.fotos }, (_, i) => ({
      url: `https://subida.invalid/foto-${i + 1}`,
      ...(b.pies[i] ? { pie: b.pies[i] } : {})
    }))
  }
  return sinVacios(ficha)
}

export function armarPrivado(b: Borrador): Record<string, unknown> {
  const { documento, mismoWhatsapp, ...resto } = b.privado
  const privado: Record<string, unknown> = { ...resto }
  delete privado.ruc
  delete privado.cedula
  if (documento) {
    const leido = leerDocumento(documento)
    if ('ruc' in leido) privado.ruc = leido.ruc
    else if ('cedula' in leido) privado.cedula = leido.cedula
  }
  if (mismoWhatsapp && b.ficha.whatsapp) privado.contactoWhatsapp = b.ficha.whatsapp
  // El motivo solo se manda si dice que no da factura.
  if (b.ficha.factura !== false) delete privado.motivoSinFactura
  return sinVacios(privado)
}
