import type { Ficha, Privado } from '../../ficha/esquema'

export interface Borrador {
  version: 1
  paso: number
  /** Nunca lleva `logo` ni `fotos`: las imágenes viven aparte. */
  ficha: Partial<Ficha>
  pies: string[]
  /** `documento` solo puede venir de un borrador viejo: ya no se pide (D-053) y se descarta. */
  privado: Partial<Privado> & { documento?: string; mismoWhatsapp?: boolean }
  guardado?: string
}

export interface Imagenes {
  logo: boolean
  fotos: number
}

/** Un alta nueva arranca con "Sí, doy factura" marcado (D-049). */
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
  const { documento: _documento, mismoWhatsapp, ...resto } = b.privado
  const privado: Record<string, unknown> = { ...resto }
  // El RUC y la cédula ya no se piden (D-053): no se mandan aunque vengan de un borrador viejo.
  delete privado.ruc
  delete privado.cedula
  if (mismoWhatsapp && b.ficha.whatsapp) privado.contactoWhatsapp = b.ficha.whatsapp
  // El motivo solo se manda si dice que no da factura.
  if (b.ficha.factura !== false) delete privado.motivoSinFactura
  // Qué es en el negocio solo se manda si dijo que el negocio es suyo.
  if (privado.esDueno !== true) delete privado.contactoCargo
  // "Quiero ser socia" solo se manda si dijo que el negocio es suyo.
  if (privado.esDueno === false && privado.esSocia === 'quiero') delete privado.esSocia
  return sinVacios(privado)
}
