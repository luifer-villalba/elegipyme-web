import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { beforeAll, describe, expect, it } from 'vitest'
import AhoraMismo from '../src/components/ficha/AhoraMismo.astro'
import ArmaTuPedido from '../src/components/ficha/ArmaTuPedido.astro'
import type { Ficha } from '../src/lib/ficha/esquema'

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
