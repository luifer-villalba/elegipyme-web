/**
 * Lo mínimo de D1 y R2 que usa el alta. Propio, para no depender de los tipos de Cloudflare;
 * los bindings reales lo cumplen y las pruebas lo arman sobre node:sqlite.
 */
export interface Sentencia {
  bind(...valores: unknown[]): Sentencia
  first<T>(): Promise<T | null>
  all<T>(): Promise<{ results: T[] }>
  run(): Promise<unknown>
}

export interface BaseD1 {
  prepare(sql: string): Sentencia
  /** Todo o nada: si una falla, no queda ninguna. */
  batch(sentencias: Sentencia[]): Promise<unknown[]>
}

export interface CajaR2 {
  put(clave: string, valor: Uint8Array, opciones?: { httpMetadata?: { contentType?: string } }): Promise<unknown>
  delete(claves: string | string[]): Promise<unknown>
}
