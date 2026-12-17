import type { Borrador } from './borrador'

export const CLAVE_BORRADOR = 'elegipyme:borrador'

/** La forma de `localStorage`. */
export interface Almacen {
  getItem(k: string): string | null
  setItem(k: string, v: string): void
  removeItem(k: string): void
}

function dos(n: number): string {
  return String(n).padStart(2, '0')
}

/** Guarda el borrador y devuelve la hora local "HH:MM"; `undefined` si no pudo guardar. */
export function guardarBorrador(almacen: Almacen | undefined, b: Borrador, ahora: Date): string | undefined {
  if (!almacen) return undefined
  try {
    almacen.setItem(CLAVE_BORRADOR, JSON.stringify({ ...b, guardado: ahora.toISOString() }))
    return `${dos(ahora.getHours())}:${dos(ahora.getMinutes())}`
  } catch {
    return undefined
  }
}

export function leerBorrador(almacen: Almacen | undefined): Borrador | undefined {
  if (!almacen) return undefined
  try {
    const crudo = almacen.getItem(CLAVE_BORRADOR)
    if (!crudo) return undefined
    const v: unknown = JSON.parse(crudo)
    if (typeof v !== 'object' || v === null) return undefined
    const o = v as Record<string, unknown>
    if (o.version !== 1 || typeof o.paso !== 'number') return undefined
    return v as Borrador
  } catch {
    return undefined
  }
}

export function borrarBorrador(almacen: Almacen | undefined): void {
  try {
    almacen?.removeItem(CLAVE_BORRADOR)
  } catch {
    // modo privado o almacén bloqueado: no hay nada que borrar
  }
}

export interface CajaImagenes {
  poner(clave: 'logo' | `foto-${number}`, b: Blob): Promise<void>
  sacar(clave: string): Promise<Blob | undefined>
  quitar(clave: string): Promise<void>
  vaciar(): Promise<void>
}

const BASE = 'elegipyme'
const ALMACEN = 'imagenes'

function promesa<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function terminada(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export function abrirCajaImagenes(idb: IDBFactory | undefined): Promise<CajaImagenes | undefined> {
  if (!idb) return Promise.resolve(undefined)
  return new Promise((resolve) => {
    let req: IDBOpenDBRequest
    try {
      req = idb.open(BASE, 1)
    } catch {
      resolve(undefined)
      return
    }
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(ALMACEN)) req.result.createObjectStore(ALMACEN)
    }
    req.onerror = () => resolve(undefined)
    req.onblocked = () => resolve(undefined)
    req.onsuccess = () => {
      const db = req.result
      const tienda = (modo: IDBTransactionMode) => {
        const tx = db.transaction(ALMACEN, modo)
        return { tx, store: tx.objectStore(ALMACEN) }
      }
      resolve({
        async poner(clave, b) {
          const { tx, store } = tienda('readwrite')
          store.put(b, clave)
          await terminada(tx)
        },
        async sacar(clave) {
          const { store } = tienda('readonly')
          const v = await promesa(store.get(clave))
          return v instanceof Blob ? v : undefined
        },
        async quitar(clave) {
          const { tx, store } = tienda('readwrite')
          store.delete(clave)
          await terminada(tx)
        },
        async vaciar() {
          const { tx, store } = tienda('readwrite')
          store.clear()
          await terminada(tx)
        }
      })
    }
  })
}
