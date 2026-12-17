import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { beforeAll, describe, expect, it } from 'vitest'
import { seccionesVacias } from '../scripts/secciones-vacias.mjs'
import AhoraMismo from '../src/components/ficha/AhoraMismo.astro'
import ArmaTuPedido from '../src/components/ficha/ArmaTuPedido.astro'
import ComoComprar from '../src/components/ficha/ComoComprar.astro'
import Confianza from '../src/components/ficha/Confianza.astro'
import HorariosYDonde from '../src/components/ficha/HorariosYDonde.astro'
import PymeAPyme from '../src/components/ficha/PymeAPyme.astro'
import QueOfrece from '../src/components/ficha/QueOfrece.astro'
import Trabajos from '../src/components/ficha/Trabajos.astro'
import ejemplo from '../src/data/fichas-ejemplo.json'
import { type FilaDia, marcarHoy } from '../src/islands/ahora'
import type { Ficha } from '../src/lib/ficha/esquema'
import { diaDeHoy } from '../src/lib/ficha/horario'
import { nombreCorto } from '../src/lib/ficha/nombre'

let container: AstroContainer
beforeAll(async () => {
  container = await AstroContainer.create()
})

const WA = { whatsapp: '595981000000', llamar: '+595981000000', mostrar: '0981 000 000' }
const FIJO = { llamar: '+59521000000', mostrar: '021 000 000' }
const PRECIOS: Ficha['precios'] = [
  { que: 'Pan de horno de barro, docena', desde: 18000 },
  { que: 'Torta "especial" & más', desde: 120000 }
]

const ahora = (ficha: Partial<Ficha>) => container.renderToString(AhoraMismo, { props: { ficha } })
const pedido = (ficha: Partial<Ficha>, slug = 'x') => container.renderToString(ArmaTuPedido, { props: { ficha, slug } })

describe('Ahora mismo', () => {
  it('sin horarios ni cobertura, no hay sección', async () => {
    expect(await ahora({})).not.toContain('aria-labelledby="t-ahora"')
  })
  it('cobertura "solo en su ciudad" sin ciudad ni horarios: nada que decir, no hay sección', async () => {
    expect(await ahora({ cobertura: { tipo: 'ciudad' } })).not.toContain('t-ahora')
  })
  it('con horarios, el resumen de la semana se lee sin JS', async () => {
    const html = await ahora({
      horarios: { lu: [{ abre: '06:00', cierra: '19:00' }], ma: [{ abre: '06:00', cierra: '19:00' }] }
    })
    expect(html).toContain('aria-labelledby="t-ahora"')
    expect(html).toContain('Lunes y martes: 6:00 a 19:00')
  })
  it('con cobertura, el texto fijo se lee sin JS y el elegir ciudad arranca oculto', async () => {
    const html = await ahora({ cobertura: { tipo: 'central' } })
    expect(html).toContain('aria-labelledby="t-ahora"')
    expect(html).toContain('Asunción y todo Central')
    expect(html).toMatch(/<div[^>]*data-elegir-ciudad[^>]*hidden/)
    expect(html).not.toContain('data-estado')
  })
})

describe('Armá tu pedido', () => {
  it('sin WhatsApp no hay pedido aunque haya precios', async () => {
    expect(await pedido({ precios: PRECIOS })).not.toContain('t-pedido')
    expect(await pedido({ precios: PRECIOS, whatsapp: FIJO })).not.toContain('t-pedido')
  })
  it('sin precios no hay pedido', async () => {
    expect(await pedido({ whatsapp: WA })).not.toContain('t-pedido')
  })
  it('una casilla por precio, con el precio en guaraníes y el link sin items', async () => {
    const html = await pedido({ precios: PRECIOS, whatsapp: WA })
    expect(html).toContain('aria-labelledby="t-pedido"')
    expect(html.match(/type="checkbox"/g)).toHaveLength(2)
    expect(html).toContain('Gs. 18.000')
    expect(html).toContain('Gs. 120.000')
    expect(html).toContain('https://wa.me/595981000000?text=Hola%2C%20te%20encontr')
  })
})

const ofrece = (ficha: Partial<Ficha>) => container.renderToString(QueOfrece, { props: { ficha, slug: 'x' } })
const trabajos = (ficha: Partial<Ficha>) => container.renderToString(Trabajos, { props: { ficha } })
const p2p = (ficha: Partial<Ficha>) =>
  container.renderToString(PymeAPyme, { props: { ficha: { nombre: 'Panificados Doña Rosa', ...ficha } } })
/** La página entera de bloques nuevos, para ver qué secciones aparecen juntas. */
const bloques = async (ficha: Partial<Ficha>) => (await ofrece(ficha)) + (await trabajos(ficha)) + (await p2p(ficha))

describe('Qué ofrece, trabajos y pyme a pyme', () => {
  it('ficha con solo productos: hay "Qué ofrece" y no hay trabajos ni pyme a pyme', async () => {
    const html = await bloques({ productos: ['Pan', 'Chipa'] })
    expect(html).toContain('aria-labelledby="t-ofrece"')
    expect(html).toContain('Chipa')
    expect(html).not.toContain('t-trabajos')
    expect(html).not.toContain('t-p2p')
    expect(html).not.toContain('Lo que más nos piden')
  })
  it('ficha vacía: ningún bloque', async () => {
    const html = await bloques({})
    expect(html).not.toContain('<section')
  })
  it('lo que más nos piden y el catálogo aparecen solo si están', async () => {
    const html = await ofrece({ masPedido: ['Chipa'], catalogo: 'https://example.com/c' })
    expect(html).toContain('Lo que más nos piden')
    expect(html).toContain('href="https://example.com/c"')
  })
  it('trabajos: figure con pie, lazy y con medidas', async () => {
    const html = await trabajos({
      fotos: [{ url: '/muestra/a.svg', pie: 'Torta de dos pisos' }, { url: '/muestra/b.svg' }]
    })
    expect(html).toContain('aria-labelledby="t-trabajos"')
    expect(html.match(/<figure/g)).toHaveLength(2)
    expect(html.match(/<figcaption/g)).toHaveLength(1)
    expect(html.match(/loading="lazy"/g)).toHaveLength(2)
    expect(html).toMatch(/<img[^>]*width="\d+"[^>]*height="\d+"/)
  })
  it('trabajos: con pie, alt vacío (el pie ya lo dice); sin pie, alt propio', async () => {
    const html = await trabajos({
      nombre: 'Panificados Doña Rosa',
      fotos: [{ url: '/muestra/a.svg', pie: 'Torta de dos pisos' }, { url: '/muestra/b.svg' }]
    })
    // Astro escribe alt="" como `alt` a secas: es lo mismo en HTML.
    expect(html).toMatch(/<img src="\/muestra\/a.svg" alt(="")?[ >]/)
    expect(html.match(/Torta de dos pisos/g)).toHaveLength(1)
    expect(html).toContain('alt="Trabajo 2 de Panificados Doña Rosa"')
  })
  it('factura: false no imprime nada sobre factura', async () => {
    const html = await p2p({ factura: false, capacidad: '2-5' })
    expect(html).toContain('t-p2p')
    expect(html.toLowerCase()).not.toContain('factura')
  })
  it('factura: true dice "Emite factura legal"', async () => {
    expect(await p2p({ factura: true })).toContain('Emite factura legal')
  })
  it('sin busca: título "Para empresas" y sin "Lo que busca"', async () => {
    const html = await p2p({ busca: [], pedidoMinimo: '50 unidades' })
    expect(html).toContain('Para empresas')
    expect(html).not.toContain('Lo que busca')
    expect(html).toContain('50 unidades')
  })
  it('con busca: título con el nombre corto y la lista', async () => {
    const html = await p2p({ busca: ['Harina por bolsa'], vendeA: ['consumidor', 'empresas'], capacidad: '6-20' })
    expect(html).toContain('Doña Rosa vende y también compra')
    expect(html).toContain('Lo que busca')
    expect(html).toContain('Harina por bolsa')
    expect(html).toContain('Consumidor final, empresas')
    expect(html).toContain('De 6 a 20 personas')
  })
  it('solo vende a consumidor final: no hay bloque para empresas', async () => {
    expect(await p2p({ vendeA: ['consumidor'] })).not.toContain('t-p2p')
  })
})

describe('Nombre corto', () => {
  it('saca la palabra del rubro del principio', () => {
    expect(nombreCorto('Panificados Doña Rosa')).toBe('Doña Rosa')
    expect(nombreCorto('Metalúrgica San Roque')).toBe('San Roque')
  })
  it('deja el nombre como está si no hay qué sacar o quedaría raro', () => {
    expect(nombreCorto('Ronmariel')).toBe('Ronmariel')
    expect(nombreCorto('Rincón de Paz')).toBe('Rincón de Paz')
    expect(nombreCorto('Taller de Costura Ana')).toBe('Taller de Costura Ana')
    expect(nombreCorto('Panificados')).toBe('Panificados')
  })
  it('saca la sociedad del final', () => {
    expect(nombreCorto('Ferretería El Clavo S.A.')).toBe('El Clavo')
  })
})

const comprar = (ficha: Partial<Ficha>) => container.renderToString(ComoComprar, { props: { ficha } })
const donde = (ficha: Partial<Ficha>) => container.renderToString(HorariosYDonde, { props: { ficha, slug: 'x' } })
const confianza = (ficha: Partial<Ficha>) => container.renderToString(Confianza, { props: { ficha } })
/** Todos los bloques de la ficha, en el orden de la página. */
const fichaEntera = async (ficha: Partial<Ficha>) =>
  (await ofrece(ficha)) +
  (await ahora(ficha)) +
  (await pedido(ficha)) +
  (await trabajos(ficha)) +
  (await p2p(ficha)) +
  (await comprar(ficha)) +
  (await donde(ficha)) +
  (await confianza(ficha))

describe('Cómo comprar, horarios y dónde, confianza', () => {
  it('ficha con solo horarios del lunes: 7 filas y 6 dicen "Cerrado"', async () => {
    const html = await donde({ horarios: { lu: [{ abre: '08:00', cierra: '12:00' }] } })
    expect(html).toContain('aria-labelledby="t-donde"')
    expect(html.match(/<tr/g)).toHaveLength(7)
    expect(html.match(/>Cerrado</g)).toHaveLength(6)
    expect(html).toContain('8:00 a 12:00')
    expect(html).toMatch(/<tr[^>]*data-dia="0"/)
    // El nombre del día sigue a la fila en negrita que marca la isla.
    expect(html).toMatch(/<th[^>]*\[tr\.font-extrabold_&(amp;)?\]:font-extrabold/)
  })
  it('horario cortado: las dos franjas en la misma fila', async () => {
    const html = await donde({
      horarios: {
        lu: [
          { abre: '08:00', cierra: '12:00' },
          { abre: '14:00', cierra: '18:30' }
        ]
      }
    })
    expect(html).toContain('8:00 a 12:00 y 14:00 a 18:30')
  })
  it('sin horarios ni dónde ni contacto: no hay sección', async () => {
    expect(await donde({})).not.toContain('<section')
    expect(await donde({ horarios: {} })).not.toContain('<section')
  })
  it('sin horarios no hay tabla; la dirección trae referencia y "Cómo llegar"', async () => {
    const html = await donde({
      direccion: { texto: 'Calle 1 & 2, Luque', referencia: 'Frente a la plaza', lat: -25.2, lng: -57.4 }
    })
    expect(html).not.toContain('<table')
    expect(html).toContain('Calle 1 &amp; 2, Luque')
    expect(html).toContain('Frente a la plaza')
    expect(html).toContain('Cómo llegar')
    expect(html).toContain('query=-25.2%2C-57.4')
  })
  it('fijo, email, web y redes, cada uno solo si está', async () => {
    const solo = await donde({ emailPublico: 'a@example.com' })
    expect(solo).toContain('mailto:a@example.com')
    expect(solo).not.toContain('tel:')
    expect(solo).not.toContain('Redes')
    const todo = await donde({
      fijo: FIJO,
      web: 'https://example.com',
      redes: [{ clave: 'instagram', nombre: 'Instagram', url: 'https://example.com/ig' }]
    })
    expect(todo).toContain('tel:+59521000000')
    expect(todo).toContain('021 000 000')
    expect(todo).toContain('example.com')
    expect(todo).toContain('Instagram')
  })
  it('sin preguntas, detrás ni certificaciones: no hay confianza', async () => {
    expect(await confianza({})).not.toContain('t-confianza')
    expect(await confianza({ preguntas: [], certificaciones: [] })).not.toContain('t-confianza')
  })
  it('confianza: quién está detrás, preguntas con details y certificaciones', async () => {
    const html = await confianza({
      detras: { nombre: 'Rosa', foto: '/muestra/x.svg' },
      preguntas: [{ p: '¿Dan factura?', r: 'Sí.' }],
      certificaciones: ['Registro INAN']
    })
    expect(html).toContain('aria-labelledby="t-confianza"')
    expect(html).toContain('Rosa')
    expect(html).toMatch(/<img[^>]*src="\/muestra\/x.svg"/)
    expect(html).toMatch(/<details[^>]*>\s*<summary[^>]*>¿Dan factura\?<\/summary>/)
    expect(html).toContain('Registro INAN')
  })
  it('confianza con solo preguntas: el título es "Preguntas frecuentes", una sola vez', async () => {
    const html = await confianza({ preguntas: [{ p: '¿Dan factura?', r: 'Sí.' }] })
    expect(html.match(/Preguntas frecuentes/g)).toHaveLength(1)
    expect(html).not.toContain('Quién está detrás')
  })
  it('cómo comprar: atención, envío, pagos, pasos numerados y entrega', async () => {
    const html = await comprar({
      atencion: ['local', 'envios'],
      envio: ['propio', 'retiro'],
      pagos: ['efectivo', 'qr'],
      comoPedir: ['Escribinos.', 'Pagás.'],
      entrega: 'En el día'
    })
    expect(html).toContain('aria-labelledby="t-comprar"')
    expect(html).toContain('En el local y con envíos')
    expect(html).toContain('Envío propio y retiro en el local')
    expect(html).toContain('Efectivo y pago con QR')
    expect(html.match(/<li/g)).toHaveLength(2)
    expect(html).toContain('<ol')
    expect(html).toContain('En el día')
  })
  it('cómo comprar con un solo dato: solo esa fila, y sin datos no hay sección', async () => {
    const html = await comprar({ pagos: ['efectivo'] })
    expect(html).toContain('Medios de pago')
    expect(html).not.toContain('Cómo pedir')
    expect(html).not.toContain('Envío')
    expect(await comprar({})).not.toContain('<section')
  })
  it('a-y-l-novedades: ninguna sección con título y nada más', async () => {
    const ayl = ejemplo.find((f) => f.slug === 'a-y-l-novedades')
    expect(ayl).toBeDefined()
    const html = await fichaEntera(ayl?.datos as Partial<Ficha>)
    expect(html).toContain('<h2')
    expect(seccionesVacias(html)).toEqual([])
  })
  it('ficha con un solo dato opcional: ningún título vacío', async () => {
    for (const ficha of [
      { pagos: ['efectivo'] },
      { emailPublico: 'a@example.com' },
      { certificaciones: ['X'] }
    ] as Partial<Ficha>[]) {
      expect(seccionesVacias(await fichaEntera(ficha))).toEqual([])
    }
  })
  it('el día de hoy, con la hora de Asunción (0 = lunes)', () => {
    // Lunes 15/12/2025 a las 23:30 en Asunción (UTC-3) ya es martes en UTC.
    expect(diaDeHoy(new Date('2025-12-16T02:30:00Z'))).toBe(0)
    expect(diaDeHoy(new Date('2025-12-21T15:00:00Z'))).toBe(6)
  })
})

/** Una fila de mentira con lo mínimo que usa la isla. */
function filaFalsa(dia: number) {
  const clases = new Set<string>()
  const atributos = new Map<string, string>()
  const fila: FilaDia = {
    dataset: { dia: String(dia) },
    classList: {
      add: (...c: string[]) => {
        for (const x of c) clases.add(x)
      },
      remove: (...c: string[]) => {
        for (const x of c) clases.delete(x)
      }
    },
    setAttribute: (n, v) => void atributos.set(n, v),
    removeAttribute: (n) => void atributos.delete(n)
  }
  return { fila, clases, atributos }
}

describe('Isla: el día de hoy en la tabla de horarios', () => {
  it('solo la fila de hoy queda en negrita y con aria-current', () => {
    const filas = [0, 1, 2, 3, 4, 5, 6].map(filaFalsa)
    marcarHoy(
      filas.map((f) => f.fila),
      2
    )
    filas.forEach((f, i) => {
      expect(f.clases.has('font-extrabold')).toBe(i === 2)
      expect(f.atributos.get('aria-current')).toBe(i === 2 ? 'date' : undefined)
    })
    marcarHoy(
      filas.map((f) => f.fila),
      6
    )
    expect(filas[2].clases.has('font-extrabold')).toBe(false)
    expect(filas[6].atributos.get('aria-current')).toBe('date')
  })
  it('si no se sabe qué día es, ninguna fila se marca', () => {
    const filas = [0, 1, 2].map(filaFalsa)
    marcarHoy(
      filas.map((f) => f.fila),
      undefined
    )
    expect(filas.some((f) => f.clases.size > 0 || f.atributos.size > 0)).toBe(false)
  })
})
