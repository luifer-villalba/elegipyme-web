import { readFileSync } from 'node:fs'
import { expect, type Page, test } from '@playwright/test'
import { contrasteEnOscuro, revisarContraste, tablaProblemas } from './apoyo/contraste'

// Una ficha de ejemplo (el build de las pruebas no tiene D1): la primera de slugs.json.
const ejemplo = JSON.parse(readFileSync('src/data/fichas-ejemplo.json', 'utf8')) as { slug?: string }[]
const SLUG = ejemplo.map((f) => f.slug).find(Boolean) as string

const sinDesborde = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)

const contrasteEnClaro = async (page: Page, paso: string) => {
  const problemas = await revisarContraste(page)
  expect(problemas, `Texto con poco contraste en claro (${paso}):\n${tablaProblemas(problemas)}`).toEqual([])
}

/** Turnstile de mentira: da un token al toque, sin salir a internet. */
async function turnstileDePrueba(page: Page) {
  await page.route('https://challenges.cloudflare.com/**', (r) =>
    r.fulfill({
      contentType: 'text/javascript',
      body: 'window.turnstile={render:function(el,o){setTimeout(function(){o.callback("token-e2e")},0);return "t1"},remove:function(){}}'
    })
  )
}

test.describe('pedir un cambio o la baja a 360 px', () => {
  test('la ficha trae el link al pie', async ({ page }) => {
    await page.goto(`/${SLUG}`)
    const link = page.locator('[data-pedir-cambio] a')
    await expect(link).toHaveText('Pedí un cambio o que la saquemos')
    await expect(link).toHaveAttribute('href', `/pedir-cambio?ficha=${SLUG}`)
  })

  test('el formulario manda slug, motivo y contacto', async ({ page }) => {
    const errores: string[] = []
    page.on('pageerror', (e) => errores.push(e.message))
    await turnstileDePrueba(page)
    let enviado: { cuerpo: Record<string, unknown>; token?: string } | undefined
    await page.route('**/api/pedidos', async (r) => {
      enviado = { cuerpo: r.request().postDataJSON(), token: r.request().headers()['cf-turnstile-response'] }
      await r.fulfill({ status: 201, contentType: 'application/json', body: '{"ok":true,"id":"p-1"}' })
    })

    await page.goto(`/pedir-cambio?ficha=${SLUG}`)
    await expect(page.locator('[data-ficha]')).toBeVisible()
    await sinDesborde(page)
    await contrasteEnClaro(page, 'formulario')
    await contrasteEnOscuro(page, 'formulario')

    // Sin motivo ni contacto no sale nada.
    await page.click('[data-enviar]')
    await expect(page.locator('#error-pedido-motivo')).toHaveText('Elegí qué querés pedir.')
    await expect(page.locator('#error-pedido-contacto')).toHaveText('Dejanos tu WhatsApp o tu email.')
    expect(enviado).toBeUndefined()

    await page.getByLabel('Que saquen la ficha').check()
    await page.fill('#pedido-mensaje', 'Cerramos el local.')
    await page.fill('#pedido-contacto', '0981 234 567')
    await page.click('[data-enviar]')
    await expect(page.locator('[data-listo]')).toBeVisible()
    await expect(page.locator('[data-listo]')).toContainText('Listo. Lo vamos a revisar y te escribimos.')
    expect(enviado?.cuerpo).toEqual({
      slug: SLUG,
      motivo: 'baja',
      mensaje: 'Cerramos el local.',
      contacto: '0981 234 567'
    })
    expect(enviado?.token).toBe('token-e2e')
    await sinDesborde(page)
    await contrasteEnClaro(page, 'listo')
    await contrasteEnOscuro(page, 'listo')
    expect(errores).toEqual([])
  })

  test('sin ficha en el link manda a buscarla y no deja enviar', async ({ page }) => {
    await page.goto('/pedir-cambio')
    await expect(page.locator('[data-sin-ficha]')).toBeVisible()
    await expect(page.locator('[data-enviar]')).toBeDisabled()
    await sinDesborde(page)
    await contrasteEnClaro(page, 'sin ficha')
    await contrasteEnOscuro(page, 'sin ficha')
  })
})
