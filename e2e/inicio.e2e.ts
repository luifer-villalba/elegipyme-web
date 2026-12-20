import { expect, test } from '@playwright/test'

// Inicio estilo A (plan estilo A, tarea 6), a 360 px: hero terracota con el buscador, cinta de
// rubros, frase, 3 pasos, 3 pymes al azar, 6 rubros, cinta de socios y el llamado final.

test('los 10 bloques del inicio van en orden', async ({ page }) => {
  await page.goto('/')
  const main = page.locator('main')

  const hero = main.locator('[data-bloque="hero"]')
  await expect(hero.locator('h1')).toContainText('¿Qué estás buscando?')
  await expect(hero.locator('#q-inicio')).toBeVisible()
  await expect(hero.getByRole('heading', { name: 'Probá con' })).toBeVisible()

  // Los bloques, de arriba hacia abajo, por su marca en el HTML.
  const orden = await main.evaluate((m) =>
    [...m.querySelectorAll('[data-bloque]')].map((e) => (e as HTMLElement).dataset.bloque)
  )
  expect(orden).toEqual(['hero', 'cinta-rubros', 'frase', 'pasos', 'azar', 'rubros', 'cinta-socios', 'llamado'])

  // La cinta de rubros: los 18 nombres (cada uno dos veces, para que el giro no se corte).
  const rubros = main.locator('[data-bloque="cinta-rubros"] .cinta-tramo').first().locator('> span:not(.cinta-punto)')
  await expect(rubros).toHaveCount(18)

  await expect(main.locator('[data-bloque="frase"]')).toHaveText(
    'Las pymes de Paraguay, a un WhatsApp de distancia. Sin registrarte.'
  )
  await expect(main.locator('[data-bloque="pasos"] li')).toHaveText([
    /Buscá/,
    /Elegí la pyme/,
    /Escribile por WhatsApp/
  ])

  const rubrosBloque = main.locator('[data-bloque="rubros"]')
  await expect(rubrosBloque.locator('[data-fila-rubros] > li')).toHaveCount(6)
  await expect(rubrosBloque.getByRole('link', { name: 'Los 18 rubros' })).toBeVisible()

  const socios = main.locator('[data-bloque="cinta-socios"]')
  await expect(socios.locator('.cinta-coral.cinta-gigante')).toHaveCount(1)
  await expect(socios.getByText('Ya están en Entre Pymes')).toBeVisible()
  // La cinta es aria-hidden: el lector de pantalla tiene los nombres en una lista.
  const nombres = socios.getByRole('listitem')
  expect(await nombres.count()).toBeGreaterThanOrEqual(4)
  await expect(nombres.first()).not.toBeEmpty()

  const llamado = main.locator('[data-bloque="llamado"]')
  await expect(llamado.getByRole('link', { name: 'Quiero mi ficha gratis' })).toBeVisible()
  await expect(llamado.getByRole('link', { name: 'Publicar mi pedido' })).toBeVisible()

  // A 360 px, nada se sale de costado (las cintas y la fila de rubros recortan lo suyo).
  const ancho = page.viewportSize()?.width ?? 360
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(ancho)
})

test('"Al azar" muestra 3 pymes y "Mostrame otras" las cambia', async ({ page }) => {
  await page.goto('/')
  const lista = page.locator('[data-socios-azar] [data-lista] > li')
  await expect(lista).toHaveCount(3)
  const antes = await lista.allInnerTexts()
  await page.locator('[data-ver-otros]').click()
  await expect(lista).toHaveCount(3)
  await expect.poll(() => lista.allInnerTexts()).not.toEqual(antes)
})

test('los 3 logos montados del hero se ven en la computadora y no en el celular', async ({ page }) => {
  await page.goto('/')
  const logos = page.locator('[data-logos-hero] > *')
  await expect(logos).toHaveCount(3)
  for (const logo of await logos.all()) await expect(logo).toBeHidden()

  await page.setViewportSize({ width: 1280, height: 900 })
  for (const logo of await logos.all()) await expect(logo).toBeVisible()
})

test('la fila de rubros se desliza en el celular y en escritorio entran los 6', async ({ page }) => {
  await page.goto('/')
  const fila = page.locator('[data-fila-rubros]')
  expect(await fila.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)

  await page.setViewportSize({ width: 1280, height: 900 })
  expect(await fila.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  const cajas = await Promise.all((await fila.locator('> li').all()).map((li) => li.boundingBox()))
  expect(new Set(cajas.map((c) => Math.round(c?.y ?? -1))).size).toBe(1)
})
