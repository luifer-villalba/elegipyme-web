/**
 * POST /api/solicitudes: recibe el alta de una pyme (spec §7).
 * Tamaño → Turnstile → límite por IP → lectura → validación → chequeos → imágenes a R2 → D1, en ese orden:
 * el cuerpo se lee recién con Turnstile aprobado y nada se guarda hasta que todo es válido.
 * Si falla el guardado, se borran las imágenes ya subidas.
 * Las dependencias se inyectan para probarlo sin Cloudflare.
 */
import { REDES } from '../../data/redes'
import {
  CAMPOS_PRIVADOS,
  faltaCargo,
  type Ficha,
  faltaFactura,
  faltaMotivoSinFactura,
  privadoSchema,
  solicitudSchema
} from '../ficha/esquema'
import type { AvisoNuevo } from './avisos'
import { buscarCandidatas, cruzarPadron, guardarSolicitud } from './base'
import { armarChequeos } from './chequeos'
import { controlarEnvio, type DepsControles, responder } from './controles'
import { type ImagenRevisada, MAX_BYTES_IMAGEN, revisarImagen } from './imagen'
import { calcularNivel } from './nivel'
import type { BaseD1, CajaR2 } from './tipos'

export { ENCABEZADO_TURNSTILE, hashIp, MAX_ENVIOS_POR_HORA } from './controles'

const MAX_FOTOS = 8
/**
 * Tope del pedido entero. El formulario achica las imágenes en el navegador antes de subirlas,
 * así que nueve imágenes reales entran de sobra; el tope cuida la memoria del Worker.
 */
export const MAX_BYTES_PEDIDO = 40 * 1024 * 1024

export interface Dependencias extends DepsControles {
  db?: BaseD1
  imagenes?: CajaR2
  /** Dominio público del bucket, sin barra final: https://imagenes.entrepymes.com.py */
  urlImagenes?: string
  nuevoId: () => string
  /** Se llama una vez, con la solicitud ya guardada. La Function lo corre con waitUntil. */
  avisar?: (a: AvisoNuevo) => void
}

export interface ErrorDeCampo {
  campo: string
  mensaje: string
}

const DEMASIADO_GRANDE = {
  ok: false,
  errores: [{ campo: 'fotos', mensaje: 'Las imágenes pesan demasiado juntas. Probá con menos fotos.' }]
}

const NO_SE_PUDO_LEER: ErrorDeCampo = {
  campo: 'formulario',
  mensaje: 'No pudimos leer lo que mandaste. Recargá la página y probá de nuevo.'
}

type Archivo = File

const esArchivo = (v: unknown): v is Archivo =>
  typeof v === 'object' && v !== null && 'arrayBuffer' in v && 'type' in v && 'size' in v

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

interface Pedido {
  ficha: Record<string, unknown>
  privado: Record<string, unknown>
  logo?: Archivo
  fotos: Archivo[]
}

const GRANDE = 'grande'

/** Lee el multipart cortando apenas pasa el tope, aunque el pedido no diga su largo. */
async function leerFormulario(pedido: Request): Promise<FormData | typeof GRANDE | undefined> {
  const tipo = pedido.headers.get('content-type')
  if (!tipo?.startsWith('multipart/form-data') || !pedido.body) return undefined
  let total = 0
  const contador = new TransformStream<Uint8Array, Uint8Array>({
    transform(trozo, salida) {
      total += trozo.byteLength
      if (total > MAX_BYTES_PEDIDO) salida.error(new Error(GRANDE))
      else salida.enqueue(trozo)
    }
  })
  try {
    return await new Response(pedido.body.pipeThrough(contador), { headers: { 'content-type': tipo } }).formData()
  } catch {
    return total > MAX_BYTES_PEDIDO ? GRANDE : undefined
  }
}

/** Arma el pedido. undefined si falta algo o no es JSON. */
function leerPedido(form: FormData): Pedido | undefined {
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
  const logo = form.get('logo')
  return {
    ficha,
    privado,
    logo: esArchivo(logo) && logo.size > 0 ? logo : undefined,
    // Un campo de archivo sin elegir llega como un archivo vacío.
    fotos: form.getAll('fotos').filter((f) => esArchivo(f) && f.size > 0) as Archivo[]
  }
}

interface Imagen {
  archivo: Archivo
  bytes: Uint8Array
  revisada: ImagenRevisada
}

async function revisar(archivo: Archivo): Promise<Imagen> {
  // Un archivo de más de 10 MB no se lee: revisarImagen lo rechaza por el tamaño.
  const bytes = archivo.size > MAX_BYTES_IMAGEN ? new Uint8Array() : new Uint8Array(await archivo.arrayBuffer())
  return { archivo, bytes, revisada: revisarImagen(archivo, bytes) }
}

const extension = (i: Imagen) => (i.revisada.ok ? i.revisada.extension : 'webp')

export async function recibirSolicitud(pedido: Request, d: Dependencias): Promise<Response> {
  const { db, imagenes, urlImagenes } = d
  if (!db || !imagenes || !urlImagenes) return responder(503, { ok: false, error: 'sin-base' })
  try {
    if (Number(pedido.headers.get('content-length')) > MAX_BYTES_PEDIDO) return responder(413, DEMASIADO_GRANDE)

    const control = await controlarEnvio(pedido, db, d)
    if ('rechazo' in control) return control.rechazo

    const form = await leerFormulario(pedido)
    if (form === GRANDE) return responder(413, DEMASIADO_GRANDE)
    const leido = form && leerPedido(form)
    if (!leido) return responder(400, { ok: false, errores: [NO_SE_PUDO_LEER] })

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
    // La portada y la foto de quién está detrás todavía no se suben acá: un link de afuera no entra.
    delete ficha.portada
    if (esObjeto(ficha.detras)) ficha.detras = { ...ficha.detras, foto: undefined }
    if (claveLogo) ficha.logo = `${urlImagenes}/${claveLogo}`
    if (fotos.length) {
      ficha.fotos = clavesFotos.map((clave, n) => {
        const pie = esObjeto(pies[n]) ? pies[n].pie : undefined
        return { url: `${urlImagenes}/${clave}`, ...(pie !== undefined ? { pie } : {}) }
      })
    }

    // El motivo de no dar factura solo se guarda si la pyme dijo que no da (D-049): con "Sí", se descarta antes de validar.
    const privado = { ...leido.privado }
    if (ficha.factura !== false) delete privado.motivoSinFactura
    // Qué es en el negocio solo lo cuenta quien dice que el negocio es suyo (T4): si no, se descarta.
    if (privado.esDueno !== true) delete privado.contactoCargo
    // "Quiero ser socia" solo lo dice quien es del negocio: si dijo que no es suyo, se descarta.
    if (privado.esDueno === false && privado.esSocia === 'quiero') delete privado.esSocia

    const fichaOk = solicitudSchema.safeParse(ficha)
    const privadoOk = privadoSchema.safeParse(privado)
    const deZod = (issues: { path: PropertyKey[]; message: string }[]) =>
      issues.map((i) => ({ campo: i.path.map(String).join('.'), mensaje: i.message }))
    if (!fichaOk.success) errores.push(...deZod(fichaOk.error.issues))
    if (!privadoOk.success) errores.push(...deZod(privadoOk.error.issues))
    const sinFactura = faltaFactura(ficha)
    if (sinFactura) errores.push(sinFactura)
    // Un motivo de solo espacios ya trae el error de Zod: no se suma un segundo para el mismo campo.
    const sinMotivo = faltaMotivoSinFactura(ficha, privado)
    if (sinMotivo && !errores.some((e) => e.campo === sinMotivo.campo)) errores.push(sinMotivo)
    const sinCargo = faltaCargo(privado)
    if (sinCargo) errores.push(sinCargo)
    if (errores.length || !fichaOk.success || !privadoOk.success || !logo?.revisada.ok) {
      return responder(400, { ok: false, errores })
    }

    // Todo válido. Primero lo que solo lee; después se sube y se guarda.
    const fichaFinal: Ficha = fichaOk.data
    const chequeos = armarChequeos({
      ficha: fichaFinal,
      privado: privadoOk.data,
      logo: logo.revisada,
      candidatas: await buscarCandidatas(db),
      padron: await cruzarPadron(db, privadoOk.data, fichaFinal.nombre)
    })
    const subidas: [string, Imagen][] = [
      [claveLogo as string, logo],
      ...fotos.map((f, n): [string, Imagen] => [clavesFotos[n], f])
    ]
    try {
      const resultados = await Promise.allSettled(
        subidas.map(([clave, i]) => imagenes.put(clave, i.bytes, { httpMetadata: { contentType: i.archivo.type } }))
      )
      const falla = resultados.find((r) => r.status === 'rejected')
      if (falla) throw falla.reason
      await guardarSolicitud(db, {
        id,
        ficha: fichaFinal,
        privado: privadoOk.data,
        nivel: calcularNivel(fichaFinal),
        chequeos
      })
    } catch (error) {
      // Sin ficha guardada no quedan imágenes sueltas en R2.
      await imagenes.delete(subidas.map(([clave]) => clave)).catch(() => undefined)
      throw error
    }
    try {
      d.avisar?.({ id, datos: fichaFinal, privado: privadoOk.data, chequeos })
    } catch {
      // Un aviso que falla no cambia la respuesta: la ficha ya está guardada.
    }
    return responder(201, { ok: true, id })
  } catch (error) {
    console.error('[solicitudes]', error instanceof Error ? error.message : 'error desconocido')
    return responder(500, { ok: false, error: 'interno' })
  }
}
