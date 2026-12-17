/** Llamadas del panel a /api/admin/*. Access manda la cookie sola; acá solo se traduce el error. */
export interface Respuesta<T> {
  ok: boolean
  estado: number
  cuerpo: T & { ok?: boolean; error?: string; errores?: { campo: string; mensaje: string }[] }
}

const SIN_ACCESO = 'Tu email no tiene acceso al panel. Entrá de nuevo con el email del dueño.'

export async function llamar<T>(ruta: string, cuerpo?: object): Promise<Respuesta<T>> {
  try {
    const r = await fetch(ruta, {
      method: cuerpo ? 'POST' : 'GET',
      headers: cuerpo ? { 'Content-Type': 'application/json' } : undefined,
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      credentials: 'same-origin'
    })
    const json = (await r.json().catch(() => ({}))) as Respuesta<T>['cuerpo']
    if (r.status === 401 || r.status === 403) json.error = SIN_ACCESO
    return { ok: r.ok, estado: r.status, cuerpo: json }
  } catch {
    return { ok: false, estado: 0, cuerpo: { error: 'No hay conexión. Probá de nuevo.' } as Respuesta<T>['cuerpo'] }
  }
}
