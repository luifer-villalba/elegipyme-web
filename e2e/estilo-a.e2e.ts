import { expect, test } from '@playwright/test'

// Estilo A (D-056): la cinta se queda quieta si la persona pide menos movimiento, y a 360 px
// ninguna pantalla clave se desborda a lo ancho. Las capturas quedan en test-results/estilo-a/
// para mirarlas a ojo (no se suben al repo).

// La ficha de nombre más largo de fichas-ejemplo.json: prueba que el h1-largo entra en 360 px.
const NOMBRE_LARGO = '/legalcorpy-soluciones-corporativas-paraguay-s-r-l'

const RUTAS_360 = ['/', '/andres-giammarinaro', '/rubro/alimentos', '/buscar?q=joyas', '/sumate', NOMBRE_LARGO]

test.describe('movimiento reducido', () => {
  test.use({ reducedMotion: 'reduce' })

  test('la cinta no se anima', async ({ page }) => {
    await page.goto('/')
    const pista = page.locator('.cinta .cinta-pista').first()
    const nombre = await pista.evaluate((e) => getComputedStyle(e).animationName)
    expect(nombre).toBe('none')
  })
})

test.describe('a 360 px', () => {
  test.use({ viewport: { width: 360, height: 780 } })

  for (const ruta of RUTAS_360) {
    test(`sin scroll horizontal: ${ruta}`, async ({ page }) => {
      await page.goto(ruta)
      const { ancho, visible } = await page.evaluate(() => ({
        ancho: document.documentElement.scrollWidth,
        visible: document.documentElement.clientWidth
      }))
      expect(ancho).toBeLessThanOrEqual(visible)
    })
  }

  test('cada nombre de la cinta va en una sola línea', async ({ page }) => {
    await page.goto('/')
    const partidos = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.cinta-tramo > span:not(.cinta-punto)')]
        .filter((e) => {
          const alto = Number.parseFloat(getComputedStyle(e).lineHeight) || e.offsetHeight
          return e.getClientRects().length > 1 || e.offsetHeight > alto * 1.5
        })
        .map((e) => e.textContent)
    )
    expect(partidos).toEqual([])
  })
})

test.describe('capturas', () => {
  for (const ancho of [360, 1280]) {
    test(`inicio y ficha a ${ancho} px`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 900 })
      for (const [nombre, ruta] of [
        ['inicio', '/'],
        ['ficha', '/andres-giammarinaro']
      ]) {
        await page.goto(ruta)
        await page.screenshot({ path: `test-results/estilo-a/${nombre}-${ancho}.png`, fullPage: true })
      }
    })
  }
})
