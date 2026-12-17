import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { beforeAll, describe, expect, it } from 'vitest'
import AhoraMismo from '../src/components/ficha/AhoraMismo.astro'
import ArmaTuPedido from '../src/components/ficha/ArmaTuPedido.astro'
import PymeAPyme from '../src/components/ficha/PymeAPyme.astro'
import QueOfrece from '../src/components/ficha/QueOfrece.astro'
import Trabajos from '../src/components/ficha/Trabajos.astro'
import type { Ficha } from '../src/lib/ficha/esquema'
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
