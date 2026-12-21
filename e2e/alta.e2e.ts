import { expect, type Page, test } from '@playwright/test'
import { contrasteEnOscuro } from './apoyo/contraste'
import { consultar } from './apoyo/d1'
import { png } from './apoyo/imagenes'

const sinDesborde = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)

async function empezar(page: Page) {
  await page.goto('/sumate/cargar')
  await page.locator('[data-paso="0"] button[data-ir="1"]:not([data-guia-logo])').click()
}

async function paso1(page: Page, nombre: string) {
  await page.fill('#i-nombre', nombre)
  await page.locator('#i-nombre').blur()
  await page.click('[data-rubro="alimentos"]')
  await page.fill('#i-frase', 'Pan y facturas caseras para tu familia, en Luque.')
}

test.describe('alta de una pyme a 360 px', () => {
  test('alta completa hasta "recibimos" y la ficha queda en D1', async ({ page }) => {
    const errores: string[] = []
    page.on('pageerror', (e) => errores.push(e.message))
    const nombre = `Panadería Prueba ${Date.now()}`
    await empezar(page)
    await sinDesborde(page)
    await contrasteEnOscuro(page, 'paso 1')
    await paso1(page, nombre)
    await page.click('[data-paso="1"] [data-sig]')

    for (const p of ['pan casero', 'facturas', 'tortas']) {
      await page.fill('#i-productos', p)
      await page.keyboard.press('Enter')
    }
    await page.fill(
      '#i-descripcion',
      'Hacemos pan casero todos los días desde las 5 de la mañana. Vendemos a familias y comercios.'
    )
    await page.check('[data-vende-a][value="consumidor"]')
    await sinDesborde(page)
    await contrasteEnOscuro(page, 'paso 2')
    await page.click('[data-paso="2"] [data-sig]')

    await page.setInputFiles('#i-logo', {
      name: 'logo.png',
      mimeType: 'image/png',
      buffer: await png(page, 1000, 500, 'rgb(240, 230, 210)')
    })
    await page.setInputFiles('#i-fotos', [
      { name: 'f1.png', mimeType: 'image/png', buffer: await png(page, 1600, 1200, 'rgb(200, 60, 60)') }
    ])
    await sinDesborde(page)
    await contrasteEnOscuro(page, 'paso 3')
    await expect(async () => {
      await page.click('[data-paso="3"] [data-sig]')
      await expect(page.locator('[data-paso="4"]')).toBeVisible({ timeout: 1000 })
    }).toPass({ timeout: 15_000 })

    await page.check('[data-multi="atencion"][value="local"]')
    await page.fill('#i-direccion', 'Mcal. López 1234')
    await page.fill('#i-ciudad', 'Luque')
    await page.locator('#i-ciudad').blur()
    await page.check('[data-cobertura][value="ciudades"]')
    await page.fill('#i-cobertura-ciudades', 'Luque')
    await page.keyboard.press('Enter')
    await page.check('[data-multi="envio"][value="propio"]')
    await sinDesborde(page)
    await contrasteEnOscuro(page, 'paso 4')
    await page.click('[data-paso="4"] [data-sig]')

    await page.fill('#i-whatsapp', '0981123456')
    await page.locator('#i-whatsapp').blur()
    await page.check('[data-multi="pagos"][value="efectivo"]')
    await page.check('[data-factura][value="si"]')
    await sinDesborde(page)
    await contrasteEnOscuro(page, 'paso 5')
    await page.click('[data-paso="5"] [data-sig]')

    // Cualquiera puede cargar una pyme (T4): quien es del negocio cuenta qué es en él; quien la conoce, no.
    await expect(page.locator('input[name="contactoCargo"]').first()).toBeHidden()
    await page.check('input[name="esDueno"][value="si"]')
    await page.check('input[name="contactoCargo"][value="dueno"]')
    await page.check('input[name="esDueno"][value="no"]')
    await expect(page.locator('input[name="contactoCargo"]').first()).toBeHidden()
    await expect(page.locator('input[name="esSocia"][value="quiero"]')).toBeHidden()
    await page.fill('#i-contactoNombre', 'Luis Benítez')
    // Ya no se pide el RUC ni la cédula (D-053).
    await expect(page.locator('#i-documento')).toHaveCount(0)
    await page.check('input[name="esSocia"][value="no"]')
    await page.check('#i-aceptaDatosReales')
    await page.check('#i-aceptaPublicacion')
    await sinDesborde(page)
    await contrasteEnOscuro(page, 'paso 6')
    const respuesta = page.waitForResponse((r) => r.url().includes('/api/solicitudes'), { timeout: 45_000 })
    await page.click('[data-enviar]')
    const r = await respuesta
    expect(r.status(), await r.text()).toBe(201)

    await expect(page.locator('[data-paso="fin"]')).toBeVisible()
    await sinDesborde(page)
    await contrasteEnOscuro(page, 'recibimos')
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('borrador')))).toEqual([])
    const filas = consultar<{ estado: string; n: number; esDueno: number; cargo: string | null }>(
      `SELECT f.estado, (SELECT COUNT(*) FROM privados p WHERE p.ficha_id = f.id) AS n,
       (SELECT json_extract(p.datos, '$.esDueno') FROM privados p WHERE p.ficha_id = f.id) AS esDueno,
       (SELECT json_extract(p.datos, '$.contactoCargo') FROM privados p WHERE p.ficha_id = f.id) AS cargo
       FROM fichas f WHERE json_extract(f.datos, '$.nombre') = '${nombre}'`
    )
    expect(filas).toEqual([{ estado: 'recibida', n: 1, esDueno: 0, cargo: null }])
    expect(errores).toEqual([])
  })

  test('el borrador vuelve con "Seguir donde quedé"', async ({ page }) => {
    await empezar(page)
    await paso1(page, 'Ferretería del Borrador')
    await page.click('[data-paso="1"] [data-sig]')
    await expect(page.locator('[data-paso="2"]')).toBeVisible()
    await page.reload()
    await expect(page.locator('[data-reanudar]')).toBeVisible()
    await page.click('[data-seguir-borrador]')
    await expect(page.locator('[data-paso="2"]')).toBeVisible()
    await page.click('[data-paso="2"] [data-ir="1"]')
    await expect(page.locator('#i-nombre')).toHaveValue('Ferretería del Borrador')
    await sinDesborde(page)
  })

  test('"Que te ayude tu IA": lo que pegás llena el formulario', async ({ page }) => {
    await page.goto('/sumate/cargar')
    await page.click('[data-ia] summary')
    await page.fill(
      '[data-ia-respuesta]',
      'Acá va:\n```json\n{ "nombre": "Chipería de la IA", "rubro": "alimentos", "frase": "Chipa caliente todas las mañanas", "productos": ["Chipa", "Sopa"], "rubrosSecundarios": "x" }\n```'
    )
    await page.click('[data-ia-cargar]')
    await expect(page.locator('[data-ia-estado]')).toContainText('cargamos 4 datos')
    await expect(page.locator('[data-ia-estado]')).toContainText('No pudimos usar los otros rubros')
    await sinDesborde(page)
    await page.locator('[data-paso="0"] button[data-ir="1"]:not([data-guia-logo])').click()
    await expect(page.locator('#i-nombre')).toHaveValue('Chipería de la IA')
    await expect(page.locator('#i-frase')).toHaveValue('Chipa caliente todas las mañanas')
    await expect(page.locator('[data-rubro="alimentos"]')).toHaveAttribute('aria-pressed', 'true')
  })

  test('un borrador de antes, sin factura, vuelve con "Sí, doy factura" marcado', async ({ page }) => {
    const viejo = { version: 1, paso: 5, ficha: { nombre: 'Ferretería Vieja' }, pies: [], privado: {} }
    await page.addInitScript((b) => localStorage.setItem('elegipyme:borrador', b), JSON.stringify(viejo))
    await page.goto('/sumate/cargar')
    await page.click('[data-seguir-borrador]')
    await expect(page.locator('[data-paso="5"]')).toBeVisible()
    await expect(page.locator('[data-factura][value="si"]')).toBeChecked()
    await expect(page.locator('[data-factura][value="no"]')).not.toBeChecked()
  })

  test('con "No" en factura, el paso 6 muestra el campo del motivo; con "Sí", no', async ({ page }) => {
    const borrador = (factura: boolean) =>
      JSON.stringify({ version: 1, paso: 6, ficha: { nombre: 'Taller Sin Timbrado', factura }, pies: [], privado: {} })
    await page.addInitScript((b) => {
      if (!sessionStorage.getItem('sembrado')) {
        localStorage.setItem('elegipyme:borrador', b)
        sessionStorage.setItem('sembrado', '1')
      }
    }, borrador(false))
    await page.goto('/sumate/cargar')
    await page.click('[data-seguir-borrador]')
    await expect(page.locator('[data-paso="6"]')).toBeVisible()
    await expect(page.locator('#i-motivoSinFactura')).toBeVisible()
    await sinDesborde(page)

    await page.evaluate((b) => localStorage.setItem('elegipyme:borrador', b), borrador(true))
    await page.reload()
    await page.click('[data-seguir-borrador]')
    await expect(page.locator('[data-paso="6"]')).toBeVisible()
    await expect(page.locator('#i-motivoSinFactura')).toBeHidden()
  })

  test('sin los obligatorios: el error sale al lado del campo y el foco va ahí', async ({ page }) => {
    await empezar(page)
    await page.click('[data-paso="1"] [data-sig]')
    await expect(page.locator('[data-error="nombre"]')).not.toBeEmpty()
    await expect(page.locator('#i-nombre')).toBeFocused()
    await expect(page.locator('#i-nombre')).toHaveAttribute('aria-invalid', 'true')
    await sinDesborde(page)
  })
})
