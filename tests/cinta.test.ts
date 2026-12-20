import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { beforeAll, describe, expect, it } from 'vitest'
import Cinta from '../src/components/Cinta.astro'

let container: AstroContainer
beforeAll(async () => {
  container = await AstroContainer.create()
})

const ITEMS = ['Panaderías', 'Imprentas', 'Talleres', 'Joyerías']
const cinta = (props: Record<string, unknown>) => container.renderToString(Cinta, { props })

describe('Cinta', () => {
  it('con menos de 4 ítems no sale nada', async () => {
    expect((await cinta({ items: ITEMS.slice(0, 3) })).trim()).toBe('')
  })

  it('con 4 sale un solo bloque aria-hidden y cada ítem dos veces', async () => {
    const html = await cinta({ items: ITEMS })
    expect(html.match(/aria-hidden="true"/g)).toHaveLength(1)
    for (const item of ITEMS) expect(html.split(item).length - 1).toBe(2)
  })

  it('entre ítems hay un punto separador', async () => {
    expect(await cinta({ items: ITEMS })).toContain('·')
  })

  it('por defecto es tinta y normal; el tono agrega su clase', async () => {
    const tinta = await cinta({ items: ITEMS })
    expect(tinta).toContain('cinta-tinta')
    expect(tinta).not.toContain('cinta-gigante')
    expect(await cinta({ items: ITEMS, tono: 'coral' })).toContain('cinta-coral')
  })

  it('gigante usa el titular', async () => {
    const html = await cinta({ items: ITEMS, tamano: 'gigante' })
    expect(html).toContain('cinta-gigante')
    expect(html).toContain('titular')
  })

  it('sin emojis', async () => {
    expect(await cinta({ items: ITEMS, tono: 'terracota' })).not.toMatch(/\p{Extended_Pictographic}/u)
  })

  it('en la cinta de rubros, cada punto lleva el color de su rubro', async () => {
    const html = await cinta({
      items: ['alimentos', 'joyeria', 'textil', 'salud'].map((r) => ({ texto: r.toUpperCase(), rubro: r }))
    })
    expect(html).toContain('cinta-punto rubro-alimentos cinta-punto-rubro')
    expect(html.split('cinta-punto-rubro').length - 1).toBe(8)
  })
})
