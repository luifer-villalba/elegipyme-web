/**
 * POST /api/solicitudes: recibe el alta de una pyme (spec §7).
 * Turnstile → límite por IP → validación → imágenes a R2 → chequeos → D1, en ese orden:
 * nada se guarda hasta que todo es válido. Las dependencias se inyectan para probarlo sin Cloudflare.
 */
import { REDES } from '../../data/redes'
import { CAMPOS_PRIVADOS, type Ficha, privadoSchema, solicitudSchema } from '../ficha/esquema'
import { buscarCandidatas, contarEnvios, cruzarPadron, guardarSolicitud, registrarEnvio } from './base'
import { armarChequeos } from './chequeos'
import { type ImagenRevisada, revisarImagen } from './imagen'
import { calcularNivel } from './nivel'
import type { BaseD1, CajaR2 } from './tipos'

export const MAX_ENVIOS_POR_HORA = 5
const MAX_FOTOS = 8

export interface Dependencias {
  db?: BaseD1
  imagenes?: CajaR2
  /** Dominio público del bucket, sin barra final: https://imagenes.elegipyme.org */
  urlImagenes?: string
  verificarTurnstile: (token: string, ip: string) => Promise<boolean>
  /** Sal secreta para el hash de la IP. */
  sal: string
  ahora: () => Date
  nuevoId: () => string
}

export interface ErrorDeCampo {
  campo: string
  mensaje: string
}

const responder = (estado: number, cuerpo: object) =>
  new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  })

const NO_SE_PUDO_LEER: ErrorDeCampo = {
  campo: 'formulario',
  mensaje: 'No pudimos leer lo que mandaste. Recargá la página y probá de nuevo.'
}

/** SHA-256 de la sal más la IP, en hexadecimal. La IP no se guarda nunca. */
export async function hashIp(sal: string, ip: string): Promise<string> {
  const datos = new TextEncoder().encode(sal + ip)
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', datos))
  return Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Formato de datetime('now') de SQLite, en UTC. */
const comoSqlite = (d: Date) => d.toISOString().replace('T', ' ').slice(0, 19)

type Archivo = File

const esArchivo = (v: unknown): v is Archivo =>
  typeof v === 'object' && v !== null && 'arrayBuffer' in v && 'type' in v && 'size' in v

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

interface Pedido {
  ficha: Record<string, unknown>
  privado: Record<string, unknown>
  token: string
  logo?: Archivo
  fotos: Archivo[]
}

/** Lee el multipart. undefined si no se puede: falta algo o no es JSON. */
async function leerPedido(pedido: Request): Promise<Pedido | undefined> {
  if (!pedido.headers.get('content-type')?.startsWith('multipart/form-data')) return undefined
  let form: FormData
  try {
    form = await pedido.formData()
  } catch {
    return undefined
  }
  const json = (clave: string) => {
    const v = form.get(clave)
    if (typeof v !== 'string') return undefined
    try {
      const o: unknown = JSON.parse(v)
      return esObjeto(o) ? o : undefined
    } catch {
      return undefined
    }
  }
  const ficha = json('ficha')
  const privado = json('privado')
  if (!ficha || !privado) return undefined
  const token = form.get('cf-turnstile-response')
  const logo = form.get('logo')
  return {
    ficha,
    privado,
    token: typeof token === 'string' ? token : '',
    logo: esArchivo(logo) && logo.size > 0 ? logo : undefined,
    fotos: form.getAll('fotos').filter(esArchivo)
  }
}

interface Imagen {
  archivo: Archivo
  bytes: Uint8Array
  revisada: ImagenRevisada
}

async function revisar(archivo: Archivo): Promise<Imagen> {
  const bytes = new Uint8Array(await archivo.arrayBuffer())
  return { archivo, bytes, revisada: revisarImagen(archivo, bytes) }
}

const extension = (i: Imagen) => (i.revisada.ok ? i.revisada.extension : 'webp')

export async function recibirSolicitud(pedido: Request, d: Dependencias): Promise<Response> {
  const { db, imagenes, urlImagenes } = d
  if (!db || !imagenes || !urlImagenes) return responder(503, { ok: false, error: 'sin-base' })
  try {
    const leido = await leerPedido(pedido)
    if (!leido) return responder(400, { ok: false, errores: [NO_SE_PUDO_LEER] })

    const ip = pedido.headers.get('CF-Connecting-IP') ?? 'desconocida'
    if (!(await d.verificarTurnstile(leido.token, ip))) return responder(403, { ok: false, error: 'turnstile' })

    const hash = await hashIp(d.sal, ip)
    const haceUnaHora = comoSqlite(new Date(d.ahora().getTime() - 60 * 60 * 1000))
    if ((await contarEnvios(db, hash, haceUnaHora)) >= MAX_ENVIOS_POR_HORA) {
      return responder(429, { ok: false, error: 'limite' })
    }

    // Un dato privado mandado dentro de la ficha no llega nunca a fichas.datos.
    const ficha = { ...leido.ficha }
    for (const clave of CAMPOS_PRIVADOS) delete ficha[clave]

    const errores: ErrorDeCampo[] = []
    const redes = Array.isArray(ficha.redes) ? ficha.redes : []
    const claves = new Set(REDES.map((r) => r.clave))
    if (redes.some((r) => !esObjeto(r) || typeof r.clave !== 'string' || !claves.has(r.clave))) {
      errores.push({ campo: 'redes', mensaje: 'Elegí la red de la lista.' })
    }
    const pies = Array.isArray(ficha.fotos) ? ficha.fotos : []
    if (leido.fotos.length > MAX_FOTOS) errores.push({ campo: 'fotos', mensaje: 'Como mucho 8 fotos.' })
    else if (pies.length !== leido.fotos.length) errores.push({ campo: 'fotos', mensaje: 'Volvé a subir las fotos.' })

    const logo = leido.logo && (await revisar(leido.logo))
    const fotos = await Promise.all(leido.fotos.slice(0, MAX_FOTOS).map(revisar))
    if (logo && !logo.revisada.ok) errores.push({ campo: 'logo', mensaje: logo.revisada.mensaje })
    fotos.forEach((f, n) => {
      if (!f.revisada.ok) errores.push({ campo: `fotos.${n}`, mensaje: f.revisada.mensaje })
    })

    const id = d.nuevoId()
    const claveLogo = logo && `logos/${id}.${extension(logo)}`
    const clavesFotos = fotos.map((f, n) => `fotos/${id}/${n + 1}.${extension(f)}`)
    delete ficha.logo
    delete ficha.fotos
    if (claveLogo) ficha.logo = `${urlImagenes}/${claveLogo}`
    if (fotos.length) {
      ficha.fotos = clavesFotos.map((clave, n) => {
        const pie = esObjeto(pies[n]) ? pies[n].pie : undefined
        return { url: `${urlImagenes}/${clave}`, ...(pie !== undefined ? { pie } : {}) }
      })
    }

    const fichaOk = solicitudSchema.safeParse(ficha)
    const privadoOk = privadoSchema.safeParse(leido.privado)
    const deZod = (issues: { path: PropertyKey[]; message: string }[]) =>
      issues.map((i) => ({ campo: i.path.map(String).join('.'), mensaje: i.message }))
    if (!fichaOk.success) errores.push(...deZod(fichaOk.error.issues))
    if (!privadoOk.success) errores.push(...deZod(privadoOk.error.issues))
    if (errores.length || !fichaOk.success || !privadoOk.success || !logo?.revisada.ok) {
      return responder(400, { ok: false, errores })
    }

    // Todo válido: recién ahora se guarda.
    const subir = (clave: string, i: Imagen) =>
      imagenes.put(clave, i.bytes, { httpMetadata: { contentType: i.archivo.type } })
    await Promise.all([subir(claveLogo as string, logo), ...fotos.map((f, n) => subir(clavesFotos[n], f))])
    await registrarEnvio(db, hash)

    const fichaFinal: Ficha = fichaOk.data
    const chequeos = armarChequeos({
      ficha: fichaFinal,
      privado: privadoOk.data,
      logo: logo.revisada,
      candidatas: await buscarCandidatas(db),
      padron: await cruzarPadron(db, privadoOk.data, fichaFinal.nombre)
    })
    await guardarSolicitud(db, {
      id,
      ficha: fichaFinal,
      privado: privadoOk.data,
      nivel: calcularNivel(fichaFinal),
      chequeos
    })
    return responder(201, { ok: true, id })
  } catch (error) {
    console.error('[solicitudes]', error instanceof Error ? error.message : 'error desconocido')
    return responder(500, { ok: false, error: 'interno' })
  }
}
