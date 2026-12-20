import sharp from 'sharp'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { type Dependencias, hashIp, MAX_BYTES_PEDIDO, recibirSolicitud } from '../src/lib/alta/recibir'
import type { CajaR2 } from '../src/lib/alta/tipos'
import { crearD1 } from './apoyo/d1-sqlite'
import { fichaValida, privadoValido } from './apoyo/solicitud'

let png: Uint8Array
beforeAll(async () => {
  png = new Uint8Array(
    await sharp({ create: { width: 300, height: 300, channels: 3, background: '#ffffff' } })
      .png()
      .toBuffer()
  )
})

let db: ReturnType<typeof crearD1>
let r2: Map<string, { bytes: Uint8Array; tipo?: string }>
let turnstile: boolean
let ids: number
/** Número de subida que falla (1 = la primera); 0 = ninguna. */
let r2Falla: number
let subidas: number

const caja: CajaR2 = {
  async put(clave, valor, opciones) {
    subidas++
    if (subidas === r2Falla) throw new Error('R2 no responde')
    r2.set(clave, { bytes: valor, tipo: opciones?.httpMetadata?.contentType })
  },
  async delete(claves) {
    for (const clave of [claves].flat()) r2.delete(clave)
  }
}

beforeEach(() => {
  db = crearD1()
  r2 = new Map()
  turnstile = true
  ids = 0
  r2Falla = 0
  subidas = 0
})

const deps = (extra: Partial<Dependencias> = {}): Dependencias => ({
  db,
  imagenes: caja,
  urlImagenes: 'https://img.test',
  verificarTurnstile: async () => turnstile,
  sal: 'sal-de-prueba',
  ahora: () => new Date(),
  nuevoId: () => `id-${++ids}`,
  ...extra
})

const fichaSinLogo = () => {
  const { logo: _, ...resto } = fichaValida()
  return resto
}
const archivo = (bytes: Uint8Array, tipo = 'image/png') => new File([new Uint8Array(bytes)], 'imagen', { type: tipo })

function armar(
  o: {
    ficha?: Record<string, unknown> | string
    privado?: Record<string, unknown>
    logo?: File | null
    fotos?: File[]
  } = {}
): Request {
  const form = new FormData()
  const { logo: _, ...sinLogo } = fichaValida()
  const ficha = o.ficha ?? sinLogo
  form.set('ficha', typeof ficha === 'string' ? ficha : JSON.stringify(ficha))
  form.set('privado', JSON.stringify(o.privado ?? privadoValido()))
  if (o.logo !== null) form.set('logo', o.logo ?? archivo(png))
  for (const f of o.fotos ?? []) form.append('fotos', f)
  return new Request('https://elegipyme.test/api/solicitudes', {
    method: 'POST',
    body: form,
    headers: { 'CF-Connecting-IP': '203.0.113.7', 'cf-turnstile-response': 'token' }
  })
}

const contar = (tabla: string) => (db.sqlite.prepare(`SELECT count(*) AS n FROM ${tabla}`).get() as { n: number }).n
const datosGuardados = () =>
  JSON.parse((db.sqlite.prepare('SELECT datos FROM fichas').get() as { datos: string }).datos) as Record<
    string,
    unknown
  >
const campos = async (res: Response) =>
  ((await res.json()) as { errores: { campo: string }[] }).errores.map((e) => e.campo)

describe('recibirSolicitud', () => {
  it('una solicitud completa queda recibida, con su logo y sus fotos', async () => {
    const { logo: _, ...sinLogo } = fichaValida()
    const res = await recibirSolicitud(
      armar({ ficha: { ...sinLogo, fotos: [{ pie: 'El local' }, {}] }, fotos: [archivo(png), archivo(png)] }),
      deps()
    )
    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({ ok: true, id: 'id-1' })
    const datos = datosGuardados()
    expect(datos.logo).toBe('https://img.test/logos/id-1.png')
    expect(datos.fotos).toEqual([
      { url: 'https://img.test/fotos/id-1/1.png', pie: 'El local' },
      { url: 'https://img.test/fotos/id-1/2.png' }
    ])
    expect(contar('privados')).toBe(1)
    expect(contar('envios')).toBe(1)
    expect([...r2.keys()].sort()).toEqual(['fotos/id-1/1.png', 'fotos/id-1/2.png', 'logos/id-1.png'])
    expect(r2.get('logos/id-1.png')?.tipo).toBe('image/png')
    const fila = db.sqlite.prepare('SELECT estado, nivel, chequeos FROM fichas').get() as Record<string, string>
    expect(fila.estado).toBe('recibida')
    expect(fila.nivel).toBe('lista')
    expect(JSON.parse(fila.chequeos)).toMatchObject({ celular: true, logo: 'ok', duplicados: [] })
  })

  it('avisa una sola vez, con la solicitud guardada', async () => {
    const avisos: unknown[] = []
    const res = await recibirSolicitud(armar(), deps({ avisar: (a) => avisos.push(a) }))
    expect(res.status).toBe(201)
    expect(avisos).toHaveLength(1)
    expect(avisos[0]).toMatchObject({
      id: 'id-1',
      datos: { nombre: fichaValida().nombre, logo: 'https://img.test/logos/id-1.png' },
      privado: { contactoNombre: privadoValido().contactoNombre },
      chequeos: { celular: true }
    })
  })

  it('un aviso que tira no cambia el 201', async () => {
    const res = await recibirSolicitud(
      armar(),
      deps({
        avisar: () => {
          throw new Error('sin Resend')
        }
      })
    )
    expect(res.status).toBe(201)
  })

  it('una solicitud que no se guarda no avisa', async () => {
    const avisos: unknown[] = []
    const res = await recibirSolicitud(armar({ ficha: '{roto' }), deps({ avisar: (a) => avisos.push(a) }))
    expect(res.status).toBe(400)
    const sinTurnstile = await recibirSolicitud(
      armar(),
      deps({ avisar: (a) => avisos.push(a), verificarTurnstile: async () => false })
    )
    expect(sinTurnstile.status).toBe(403)
    expect(avisos).toHaveLength(0)
  })

  it('sin base responde 503 y no rompe', async () => {
    const res = await recibirSolicitud(armar(), deps({ db: undefined }))
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ ok: false, error: 'sin-base' })
  })

  it('una ficha que no es JSON es un 400 claro', async () => {
    const res = await recibirSolicitud(armar({ ficha: '{roto' }), deps())
    expect(res.status).toBe(400)
    expect(await campos(res)).toEqual(['formulario'])
  })

  it('algo que no es un formulario es un 400 claro', async () => {
    const res = await recibirSolicitud(
      new Request('https://elegipyme.test/api/solicitudes', { method: 'POST', body: '{}' }),
      deps()
    )
    expect(res.status).toBe(400)
    expect(await campos(res)).toEqual(['formulario'])
  })

  it('sin Turnstile no guarda nada', async () => {
    turnstile = false
    const res = await recibirSolicitud(armar(), deps())
    expect(res.status).toBe(403)
    expect(contar('fichas')).toBe(0)
    expect(r2.size).toBe(0)
  })

  it('el sexto envío de la hora desde la misma IP es un 429', async () => {
    const hash = await hashIp('sal-de-prueba', '203.0.113.7')
    for (let i = 0; i < 5; i++) db.sqlite.prepare('INSERT INTO envios (ip) VALUES (?)').run(hash)
    const res = await recibirSolicitud(armar(), deps())
    expect(res.status).toBe(429)
    expect(contar('fichas')).toBe(0)
  })

  it('un dato privado dentro de la ficha no se guarda en la ficha', async () => {
    const { logo: _, ...sinLogo } = fichaValida()
    const res = await recibirSolicitud(armar({ ficha: { ...sinLogo, ruc: '80012345-6', cedula: '123' } }), deps())
    expect(res.status).toBe(201)
    const datos = datosGuardados()
    expect(datos).not.toHaveProperty('ruc')
    expect(datos).not.toHaveProperty('cedula')
  })

  it('un logo que dice ser png y no lo es no guarda nada', async () => {
    const basura = new Uint8Array(500).map((_, i) => (i * 37) % 251)
    const res = await recibirSolicitud(armar({ logo: archivo(basura) }), deps())
    expect(res.status).toBe(400)
    expect(await campos(res)).toEqual(['logo'])
    expect(r2.size).toBe(0)
    expect(contar('fichas')).toBe(0)
    // Los rechazados también cuentan para el límite por IP.
    expect(contar('envios')).toBe(1)
  })

  it('sin logo pide el logo', async () => {
    const res = await recibirSolicitud(armar({ logo: null }), deps())
    expect(res.status).toBe(400)
    expect(await campos(res)).toContain('logo')
  })

  it('sin frase pide la frase', async () => {
    const { logo: _, frase: __, ...sinFrase } = fichaValida()
    const res = await recibirSolicitud(armar({ ficha: sinFrase }), deps())
    expect(await campos(res)).toEqual(['frase'])
  })

  it('una red que no está en la lista no pasa', async () => {
    const { logo: _, ...sinLogo } = fichaValida()
    const redes = [{ clave: 'myspace', nombre: 'MySpace', url: 'https://myspace.com/x' }]
    const res = await recibirSolicitud(armar({ ficha: { ...sinLogo, redes } }), deps())
    expect(res.status).toBe(400)
    expect(await campos(res)).toContain('redes')
  })

  it('dos pies de foto y un archivo piden subir las fotos de nuevo', async () => {
    const { logo: _, ...sinLogo } = fichaValida()
    const res = await recibirSolicitud(armar({ ficha: { ...sinLogo, fotos: [{}, {}] }, fotos: [archivo(png)] }), deps())
    expect(res.status).toBe(400)
    expect(await campos(res)).toContain('fotos')
  })

  it('los errores de los datos privados también vuelven', async () => {
    const { contactoNombre: _, ...sinNombre } = privadoValido()
    const res = await recibirSolicitud(armar({ privado: sinNombre }), deps())
    expect(await campos(res)).toEqual(['contactoNombre'])
  })

  describe('"¿Es tu negocio?" (T4)', () => {
    const privadoGuardado = () =>
      JSON.parse((db.sqlite.prepare('SELECT datos FROM privados').get() as { datos: string }).datos) as Record<
        string,
        unknown
      >

    it('sin la respuesta, la pide y no guarda nada', async () => {
      const { esDueno: _, ...sinDueno } = privadoValido()
      const res = await recibirSolicitud(armar({ privado: sinDueno }), deps())
      expect(res.status).toBe(400)
      expect(await campos(res)).toEqual(['esDueno'])
      expect(contar('fichas')).toBe(0)
    })

    it('con "Sí" y sin qué es en el negocio, lo pide', async () => {
      const { contactoCargo: _, ...sinCargo } = privadoValido()
      const res = await recibirSolicitud(armar({ privado: sinCargo }), deps())
      expect(res.status).toBe(400)
      expect(await campos(res)).toEqual(['contactoCargo'])
    })

    it('con "No, la conozco", la guarda solo en privados y descarta qué es en el negocio', async () => {
      const res = await recibirSolicitud(armar({ privado: { ...privadoValido(), esDueno: false } }), deps())
      expect(res.status).toBe(201)
      expect(privadoGuardado().esDueno).toBe(false)
      expect(privadoGuardado()).not.toHaveProperty('contactoCargo')
      expect(datosGuardados()).not.toHaveProperty('esDueno')
    })

    it('con "No, la conozco" y "Quiero ser socia", descarta ese valor y no guarda nada', async () => {
      const res = await recibirSolicitud(
        armar({ privado: { ...privadoValido(), esDueno: false, esSocia: 'quiero' } }),
        deps()
      )
      expect(res.status).toBe(400)
      expect(await campos(res)).toEqual(['esSocia'])
      expect(contar('fichas')).toBe(0)
    })
  })

  describe('factura (D-049)', () => {
    const motivo = 'Recién empiezo y todavía no tengo timbrado.'
    const privadoGuardado = () =>
      JSON.parse((db.sqlite.prepare('SELECT datos FROM privados').get() as { datos: string }).datos) as Record<
        string,
        unknown
      >
    const fichaCon = (factura: boolean) => {
      const { logo: _, ...sinLogo } = fichaValida()
      return { ...sinLogo, factura }
    }

    it('con "No" y sin motivo, pide el motivo y no guarda nada', async () => {
      const res = await recibirSolicitud(armar({ ficha: fichaCon(false) }), deps())
      expect(res.status).toBe(400)
      expect(await campos(res)).toEqual(['motivoSinFactura'])
      expect(contar('fichas')).toBe(0)
    })

    it('con "No" y un motivo, guarda el motivo solo en privados', async () => {
      const avisos: { privado: Record<string, unknown> }[] = []
      const res = await recibirSolicitud(
        armar({ ficha: fichaCon(false), privado: { ...privadoValido(), motivoSinFactura: motivo } }),
        deps({ avisar: (a) => avisos.push(a) })
      )
      expect(res.status).toBe(201)
      expect(privadoGuardado().motivoSinFactura).toBe(motivo)
      expect(datosGuardados().factura).toBe(false)
      expect(JSON.stringify(datosGuardados())).not.toContain('timbrado')
      expect(avisos[0].privado.motivoSinFactura).toBe(motivo)
    })

    it('con "Sí" y un motivo, lo descarta: ni se guarda ni se avisa', async () => {
      const avisos: { privado: Record<string, unknown> }[] = []
      const res = await recibirSolicitud(
        armar({ ficha: fichaCon(true), privado: { ...privadoValido(), motivoSinFactura: 'corto' } }),
        deps({ avisar: (a) => avisos.push(a) })
      )
      expect(res.status).toBe(201)
      expect(privadoGuardado()).not.toHaveProperty('motivoSinFactura')
      expect(avisos[0].privado).not.toHaveProperty('motivoSinFactura')
    })

    it('sin decir si da factura, pide la factura', async () => {
      const { logo: _, factura: __, ...sinFactura } = fichaValida()
      const res = await recibirSolicitud(armar({ ficha: sinFactura }), deps())
      expect(res.status).toBe(400)
      expect(await campos(res)).toEqual(['factura'])
    })

    it('con "No" y un motivo de solo espacios, da un solo error para el motivo', async () => {
      const res = await recibirSolicitud(
        armar({ ficha: fichaCon(false), privado: { ...privadoValido(), motivoSinFactura: '   ' } }),
        deps()
      )
      expect(res.status).toBe(400)
      expect(await campos(res)).toEqual(['motivoSinFactura'])
    })

    it('un motivo mandado dentro de la ficha no cuenta: va en lo privado', async () => {
      const res = await recibirSolicitud(armar({ ficha: { ...fichaCon(false), motivoSinFactura: motivo } }), deps())
      expect(res.status).toBe(400)
      expect(await campos(res)).toEqual(['motivoSinFactura'])
    })
  })

  it('un campo de fotos sin elegir no cuenta como foto', async () => {
    const res = await recibirSolicitud(
      armar({ fotos: [new File([], '', { type: 'application/octet-stream' })] }),
      deps()
    )
    expect(res.status).toBe(201)
    expect(datosGuardados()).not.toHaveProperty('fotos')
  })

  it('una portada o una foto de afuera no se guardan', async () => {
    const { logo: _, ...sinLogo } = fichaValida()
    const ficha = {
      ...sinLogo,
      portada: 'https://otro.test/p.png',
      detras: { nombre: 'Rosa', foto: 'https://otro.test/r.png' }
    }
    const res = await recibirSolicitud(armar({ ficha }), deps())
    expect(res.status).toBe(201)
    const datos = datosGuardados()
    expect(datos).not.toHaveProperty('portada')
    expect(datos.detras).toEqual({ nombre: 'Rosa' })
  })

  it('si falla el guardado no quedan imágenes en R2', async () => {
    db.sqlite.exec('PRAGMA foreign_keys = OFF')
    db.sqlite.prepare("INSERT INTO privados (ficha_id, datos) VALUES ('id-1', '{}')").run()
    db.sqlite.exec('PRAGMA foreign_keys = ON')
    const res = await recibirSolicitud(armar(), deps())
    expect(res.status).toBe(500)
    expect(r2.size).toBe(0)
    expect(contar('fichas')).toBe(0)
  })

  it('si R2 falla a mitad de camino, borra lo que alcanzó a subir', async () => {
    r2Falla = 2
    const res = await recibirSolicitud(
      armar({ ficha: { ...fichaSinLogo(), fotos: [{}, {}] }, fotos: [archivo(png), archivo(png)] }),
      deps()
    )
    expect(res.status).toBe(500)
    expect(subidas).toBe(3)
    expect(r2.size).toBe(0)
    expect(contar('fichas')).toBe(0)
  })

  it('sin token de Turnstile no lee el cuerpo', async () => {
    turnstile = false
    const pedido = armar()
    const res = await recibirSolicitud(pedido, deps())
    expect(res.status).toBe(403)
    expect(pedido.bodyUsed).toBe(false)
  })

  it('un pedido que dice pesar más del tope es un 413 sin leerlo', async () => {
    const pedido = new Request('https://elegipyme.test/api/solicitudes', {
      method: 'POST',
      body: 'x',
      headers: { 'content-length': String(MAX_BYTES_PEDIDO + 1), 'content-type': 'multipart/form-data; boundary=x' }
    })
    const res = await recibirSolicitud(pedido, deps())
    expect(res.status).toBe(413)
    expect(contar('envios')).toBe(0)
  })

  it('un pedido que pesa más del tope sin decirlo se corta mientras se lee', async () => {
    const enorme = new Uint8Array(MAX_BYTES_PEDIDO + 1024)
    const res = await recibirSolicitud(
      armar({ fotos: [archivo(enorme)], ficha: { ...fichaSinLogo(), fotos: [{}] } }),
      deps()
    )
    expect(res.status).toBe(413)
    expect(r2.size).toBe(0)
  })

  it('la respuesta no trae datos privados', async () => {
    const res = await recibirSolicitud(armar({ privado: { ...privadoValido(), ruc: '80012345-6' } }), deps())
    const texto = await res.text()
    expect(texto).not.toContain('80012345')
    expect(texto).not.toContain('Rosa Benítez')
  })
})
