import { describe, expect, it } from 'vitest'
import { ejecutarAccion, listarFichas, obtenerFicha } from '../src/lib/alta/panel/acciones'
import { crearD1 } from './apoyo/d1-sqlite'
import { fichaValida, privadoValido } from './apoyo/solicitud'

const EMAIL = 'duena@ejemplo.com'

function base(fichas: { id: string; datos?: object; estado?: string; slug?: string }[]) {
  const db = crearD1()
  for (const f of fichas) {
    db.sqlite
      .prepare('INSERT INTO fichas (id, estado, slug, datos) VALUES (?, ?, ?, ?)')
      .run(f.id, f.estado ?? 'recibida', f.slug ?? null, JSON.stringify(f.datos ?? fichaValida()))
    db.sqlite.prepare('INSERT INTO privados (ficha_id, datos) VALUES (?, ?)').run(f.id, JSON.stringify(privadoValido()))
  }
  return db
}
const fila = (db: ReturnType<typeof crearD1>, id: string) =>
  db.sqlite
    .prepare('SELECT estado, slug, socia, verificada, nivel, publicar_pendiente AS p, datos FROM fichas WHERE id = ?')
    .get(id) as Record<string, unknown>
const eventos = (db: ReturnType<typeof crearD1>, id: string) =>
  db.sqlite.prepare('SELECT quien, accion, detalle FROM eventos WHERE ficha_id = ? ORDER BY id').all(id) as {
    quien: string
    accion: string
    detalle: string | null
  }[]

describe('aprobar', () => {
  it('fija slug, estado, socia y pendiente de publicar, y deja un evento', async () => {
    const db = base([{ id: 'a' }])
    const r = await ejecutarAccion(db, 'a', 'aprobar-socia', {}, EMAIL)
    expect(r.estado).toBe(200)
    expect(r.publicar).toBe(true)
    expect(fila(db, 'a')).toMatchObject({ estado: 'aprobada', slug: 'panificados-dona-rosa', socia: 1, p: 1 })
    expect(eventos(db, 'a')).toEqual([
      { quien: EMAIL, accion: 'aprobar-socia', detalle: '{"slug":"panificados-dona-rosa"}' }
    ])
  })
  it('el doble toque da 409 y no deja otro evento', async () => {
    const db = base([{ id: 'a' }])
    await ejecutarAccion(db, 'a', 'aprobar', {}, EMAIL)
    const r = await ejecutarAccion(db, 'a', 'aprobar', {}, EMAIL)
    expect(r.estado).toBe(409)
    expect(r.publicar).toBeFalsy()
    expect(eventos(db, 'a')).toHaveLength(1)
  })
  it('si el slug ya es de otra, le suma la ciudad', async () => {
    const db = base([{ id: 'vieja', estado: 'aprobada', slug: 'panificados-dona-rosa' }, { id: 'a' }])
    await ejecutarAccion(db, 'a', 'aprobar', {}, EMAIL)
    expect(fila(db, 'a').slug).toBe('panificados-dona-rosa-luque')
  })
  it('una rechazada con slug viejo lo conserva al volver', async () => {
    const db = base([{ id: 'a', estado: 'rechazada', slug: 'nombre-de-antes' }])
    await ejecutarAccion(db, 'a', 'aprobar', {}, EMAIL)
    expect(fila(db, 'a').slug).toBe('nombre-de-antes')
  })
  it('una ficha que no pasa el esquema no se aprueba y dice qué campo', async () => {
    const db = base([{ id: 'a', datos: { ...fichaValida(), rubro: 'inventado' } }])
    const r = await ejecutarAccion(db, 'a', 'aprobar', {}, EMAIL)
    expect(r.estado).toBe(422)
    expect(r.cuerpo.errores).toEqual([expect.objectContaining({ campo: 'rubro' })])
    expect(fila(db, 'a').estado).toBe('recibida')
    expect(eventos(db, 'a')).toHaveLength(0)
  })
})

describe('corrección y rechazo', () => {
  it('pedir corrección exige un motivo de la lista', async () => {
    const db = base([{ id: 'a' }])
    expect((await ejecutarAccion(db, 'a', 'correccion', {}, EMAIL)).estado).toBe(400)
    expect((await ejecutarAccion(db, 'a', 'correccion', { motivo: 'Me cae mal' }, EMAIL)).estado).toBe(400)
    const r = await ejecutarAccion(db, 'a', 'correccion', { motivo: 'El logo no se ve bien' }, EMAIL)
    expect(r.estado).toBe(200)
    expect(fila(db, 'a').estado).toBe('correccion')
    expect(eventos(db, 'a')[0].detalle).toBe('{"motivo":"El logo no se ve bien"}')
  })
  it('"Otro" pide una nota', async () => {
    const db = base([{ id: 'a' }])
    expect((await ejecutarAccion(db, 'a', 'correccion', { motivo: 'Otro' }, EMAIL)).estado).toBe(400)
    const r = await ejecutarAccion(db, 'a', 'rechazar', { motivo: 'Otro', nota: 'Es una cadena grande' }, EMAIL)
    expect(r.estado).toBe(200)
    expect(fila(db, 'a').estado).toBe('rechazada')
  })
  it('rechazar una publicada la baja del sitio (pendiente de publicar) y guarda el slug', async () => {
    const db = base([{ id: 'a', estado: 'aprobada', slug: 'panificados-dona-rosa' }])
    const r = await ejecutarAccion(db, 'a', 'rechazar', { motivo: 'Está repetida' }, EMAIL)
    expect(r.publicar).toBe(true)
    expect(fila(db, 'a')).toMatchObject({ estado: 'rechazada', slug: 'panificados-dona-rosa', p: 1 })
  })
  it('a una aprobada no se le pide corrección', async () => {
    const db = base([{ id: 'a', estado: 'aprobada', slug: 'x' }])
    expect((await ejecutarAccion(db, 'a', 'correccion', { motivo: 'Otro', nota: 'x' }, EMAIL)).estado).toBe(409)
  })
})

describe('verificar y editar', () => {
  it('verificar marca y, si está publicada, pide publicar', async () => {
    const db = base([{ id: 'a' }, { id: 'b', estado: 'aprobada', slug: 'b' }])
    expect((await ejecutarAccion(db, 'a', 'verificar', {}, EMAIL)).publicar).toBe(false)
    expect(fila(db, 'a').verificada).toBe(1)
    expect((await ejecutarAccion(db, 'b', 'verificar', {}, EMAIL)).publicar).toBe(true)
    await ejecutarAccion(db, 'b', 'quitar-verificada', {}, EMAIL)
    expect(fila(db, 'b')).toMatchObject({ verificada: 0, p: 1 })
  })
  it('editar valida, guarda y no toca las imágenes', async () => {
    const db = base([{ id: 'a' }])
    const nuevos = { ...fichaValida(), frase: 'Chipa calentita', logo: 'https://otro.test/x.webp' }
    const r = await ejecutarAccion(db, 'a', 'editar', { datos: nuevos }, EMAIL)
    expect(r.estado).toBe(200)
    const datos = JSON.parse(fila(db, 'a').datos as string)
    expect(datos.frase).toBe('Chipa calentita')
    expect(datos.logo).toBe(fichaValida().logo)
    expect(JSON.parse(eventos(db, 'a')[0].detalle ?? '{}')).toEqual({ campos: ['frase'] })
  })
  it('editar solo toca los campos del formulario (D-024): el WhatsApp y el rubro quedan', async () => {
    const db = base([{ id: 'a' }])
    const sinFrase: Record<string, unknown> = {
      ...fichaValida(),
      rubro: 'servicios',
      whatsapp: { mostrar: '0991 000 000', wa: '595991000000' }
    }
    delete sinFrase.frase
    const r = await ejecutarAccion(db, 'a', 'editar', { datos: sinFrase }, EMAIL)
    expect(r.estado).toBe(200)
    const datos = JSON.parse(fila(db, 'a').datos as string)
    expect(datos.rubro).toBe('alimentos')
    expect(datos.whatsapp).toEqual(fichaValida().whatsapp)
    expect(datos.frase).toBeUndefined()
  })
  it('editar con datos rotos da 422 y no guarda', async () => {
    const db = base([{ id: 'a' }])
    const r = await ejecutarAccion(db, 'a', 'editar', { datos: { ...fichaValida(), nombre: '' } }, EMAIL)
    expect(r.estado).toBe(422)
    expect(JSON.parse(fila(db, 'a').datos as string).nombre).toBe(fichaValida().nombre)
  })
})

describe('lo que no existe o no se entiende', () => {
  it('ficha inexistente → 404; acción desconocida → 400', async () => {
    const db = base([{ id: 'a' }])
    expect((await ejecutarAccion(db, 'nada', 'aprobar', {}, EMAIL)).estado).toBe(404)
    expect((await ejecutarAccion(db, 'a', 'borrar', {}, EMAIL)).estado).toBe(400)
  })
})

describe('lista y detalle', () => {
  it('filtra por estado y por pendiente de publicar, sin datos privados', async () => {
    const db = base([{ id: 'a' }, { id: 'b' }])
    await ejecutarAccion(db, 'b', 'aprobar', {}, EMAIL)
    const recibidas = await listarFichas(db, { estado: 'recibida' })
    expect(recibidas.map((f) => f.id)).toEqual(['a'])
    expect(recibidas[0]).toMatchObject({ nombre: 'Panificados Doña Rosa', rubro: 'alimentos', ciudad: 'Luque' })
    expect(JSON.stringify(recibidas)).not.toContain('Benítez')
    expect((await listarFichas(db, { pendiente: true })).map((f) => f.id)).toEqual(['b'])
  })
  it('el detalle trae privados y la historia', async () => {
    const db = base([{ id: 'a' }])
    await ejecutarAccion(db, 'a', 'verificar', {}, EMAIL)
    const d = await obtenerFicha(db, 'a')
    expect(d?.privado).toMatchObject({ contactoNombre: 'Rosa Benítez' })
    expect(d?.eventos).toEqual([expect.objectContaining({ accion: 'verificar', quien: EMAIL })])
    expect(await obtenerFicha(db, 'nada')).toBeNull()
  })
})
