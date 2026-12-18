import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { beforeAll, describe, expect, it } from 'vitest'
import muestra from '../src/data/fichas-muestra.json'
import { type FichaGuardada, fichaGuardadaSchema } from '../src/lib/ficha/esquema'
import { aVista, type Socio } from '../src/lib/ficha/vista'
import Cartel from '../src/pages/[slug]/cartel.astro'
import Stickers from '../src/pages/[slug]/stickers.astro'

let container: AstroContainer
beforeAll(async () => {
  container = await AstroContainer.create()
})

const socios = (muestra as unknown[]).map((f) =>
  aVista(fichaGuardadaSchema.parse(f) as FichaGuardada, 2026, { muestra: true })
)
const render = (pagina: typeof Cartel, socio: Socio) =>
  container.renderToString(pagina, { props: { socio }, params: { slug: socio.slug } })

describe('cartel y stickers impresos', () => {
  it('el sello de Asomipymes sale solo en el cartel de una socia', async () => {
    const socia = socios.find((s) => s.socia)
    const noSocia = socios.find((s) => !s.socia)
    expect(socia && noSocia).toBeTruthy()
    expect(await render(Cartel, socia as Socio)).toContain('Socio Asomipymes')
    expect(await render(Cartel, noSocia as Socio)).not.toContain('Socio Asomipymes')
  })

  it('la hoja de stickers trae cuatro, cada uno con el QR y el link corto de la ficha', async () => {
    const s = socios[0]
    const html = await render(Stickers, s)
    expect(html.match(/class="sticker /g)).toHaveLength(4)
    expect(html.match(/aria-label="Código QR de [^"]+"/g)).toHaveLength(4)
    expect(html).toContain(`/${s.slug}`)
  })
})
