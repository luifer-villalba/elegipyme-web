import { expect, test } from '@playwright/test'

// Inicio versión B (plan inicio B y terracota, T2), a 360 px: hero con buscador, pasos y "Probá con";
// 2 pymes al azar; una fila de 6 rubros que se desliza; sin píldoras, contador ni "Así de directo".

test('el hero tiene el buscador, los tres pasos y "Probá con", sin píldoras ni contador', async ({ page }) => {
  await page.goto('/')
  const hero = page.locator('section.hero')
  await expect(hero.locator('h1')).toContainText('¿Qué estás buscando?')
  await expect(hero.locator('#q-inicio')).toBeVisible()
  await expect(hero.getByRole('list', { name: 'Cómo funciona' }).locator('li')).toHaveText([
    /1\s*Buscá/,
    /2\s*Elegí la pyme/,
    /3\s*Escribile por WhatsApp/
  ])
  await expect(hero.getByRole('heading', { name: 'Probá con' })).toBeVisible()
  await expect(hero.locator('.chip-claro').first()).toBeVisible()
  await expect(page.getByText('O elegí un rubro')).toHaveCount(0)
  // Ninguna píldora ni link a un rubro dentro del hero, se llame como se llame el bloque.
  await expect(hero.locator('.fila-pildoras, a[href^="/rubro"]')).toHaveCount(0)
  await expect(page.locator('[data-contador]')).toHaveCount(0)
  await expect(page.getByText('Así de directo')).toHaveCount(0)
})

test('"Al azar" muestra 2 pymes y "Mostrame otras" las cambia', async ({ page }) => {
  await page.goto('/')
  const lista = page.locator('[data-socios-azar] [data-lista] > li')
  await expect(lista).toHaveCount(2)
  const antes = await lista.allInnerTexts()
  await page.locator('[data-ver-otros]').click()
  await expect(lista).toHaveCount(2)
  await expect.poll(() => lista.allInnerTexts()).not.toEqual(antes)
})

test('la fila de rubros tiene 6, se desliza de costado y lleva a todos', async ({ page }) => {
  await page.goto('/rubro')
  const cantidadRubros = await page.locator('main a[href^="/rubro/"]').count()
  expect(cantidadRubros).toBeGreaterThan(0)

  await page.goto('/')
  const fila = page.locator('[data-fila-rubros]')
  await expect(fila.locator('> li')).toHaveCount(6)
  const desliza = await fila.evaluate((el) => el.scrollWidth > el.clientWidth)
  expect(desliza).toBe(true)
  // La tercera baldosa asoma: empieza antes del borde derecho y sigue afuera.
  const ancho = page.viewportSize()?.width ?? 360
  const tercera = await fila.locator('> li').nth(2).boundingBox()
  expect(tercera).not.toBeNull()
  expect(tercera?.x ?? ancho).toBeLessThan(ancho)
  expect((tercera?.x ?? 0) + (tercera?.width ?? 0)).toBeGreaterThan(ancho)
  // "Los N rubros", con N igual a los rubros que lista /rubro.
  const todos = page.locator('section[aria-labelledby="titulo-rubros"] a[href="/rubro"]')
  await expect(todos).toHaveText(`Los ${cantidadRubros} rubros`)
  // Ningún desborde de la página a 360 px: solo la fila se desliza.
  const anchoPagina = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(anchoPagina).toBeLessThanOrEqual(ancho)
})

test('en escritorio entran los 6 rubros en una sola fila', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  const fila = page.locator('[data-fila-rubros]')
  expect(await fila.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  const cajas = await Promise.all((await fila.locator('> li').all()).map((li) => li.boundingBox()))
  expect(cajas).toHaveLength(6)
  const tops = new Set(cajas.map((c) => Math.round(c?.y ?? -1)))
  expect([...tops]).toHaveLength(1)
  const ultima = cajas[5]
  expect((ultima?.x ?? 0) + (ultima?.width ?? 0)).toBeLessThanOrEqual(1280)
})
