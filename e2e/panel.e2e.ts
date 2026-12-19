import { expect, type Page, type Route, test } from '@playwright/test'
import { contrasteEnOscuro } from './apoyo/contraste'

// El panel real pide Cloudflare Access; acá el API se reemplaza con page.route (sin atajos en producción).
const chequeos = { duplicados: [], celular: true, logo: 'ok', socia: null }
const fila = (id: string, nombre: string) => ({
  id,
  estado: 'recibida',
  slug: null,
  nombre,
  rubro: 'alimentos',
  ciudad: 'Luque',
  socia: false,
  verificada: false,
  nivel: null,
  pendiente: false,
  creada: '2026-12-17 10:00:00',
  chequeos
})
const detalle = (estado = 'recibida', eventos: object[] = []) => ({
  id: 'a1',
  estado,
  slug: estado === 'aprobada' ? 'chiperia-dona-rosa' : null,
  socia: false,
  verificada: false,
  nivel: null,
  pendiente: estado === 'aprobada',
  creada: '2026-12-17 10:00:00',
  actualizada: '2026-12-17 10:00:00',
  chequeos,
  datos: {
    nombre: 'Chipería Doña Rosa',
    rubro: 'alimentos',
    frase: 'Chipa caliente todos los días',
    descripcion: 'Hacemos chipa y sopa paraguaya para eventos.',
    productos: ['Chipa almidón', 'Sopa paraguaya'],
    ciudad: 'Luque',
    whatsapp: { whatsapp: '595981000000', llamar: '+595981000000', mostrar: '0981 000 000' }
  },
  privado: {
    contactoNombre: 'Persona de Prueba',
    contactoCargo: 'dueno',
    contactoWhatsapp: { whatsapp: '595981000000', llamar: '+595981000000', mostrar: '0981 000 000' },
    cedula: '1234567',
    esSocia: 'no'
  },
  eventos: [{ quien: 'formulario', accion: 'recibida', detalle: null, cuando: '2026-12-17 10:00:00' }, ...eventos]
})

interface Simulado {
  pedidos: object[]
  responder: (cuerpo: Record<string, unknown>) => { status: number; body: object; estado?: string }
}

async function armar(page: Page, responder: Simulado['responder']): Promise<Simulado> {
  const sim: Simulado = { pedidos: [], responder }
  let estado = 'recibida'
  let eventos: object[] = []
  await page.route('**/api/admin/**', async (ruta: Route) => {
    const pedido = ruta.request()
    const url = new URL(pedido.url())
    const json = (status: number, body: object) =>
      ruta.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
    if (url.pathname === '/api/admin/fichas') {
      const fichas = url.searchParams.get('pendiente')
        ? []
        : [fila('a1', 'Chipería Doña Rosa'), fila('a2', 'Taller Benítez')]
      return json(200, { ok: true, fichas })
    }
    if (pedido.method() === 'POST') {
      const cuerpo = pedido.postDataJSON() as Record<string, unknown>
      sim.pedidos.push(cuerpo)
      const r = sim.responder(cuerpo)
      if (r.estado) {
        estado = r.estado
        eventos = [
          ...eventos,
          { quien: 'panel', accion: cuerpo.accion, detalle: cuerpo, cuando: '2026-12-17 11:00:00' }
        ]
      }
      return json(r.status, r.body)
    }
    return json(200, { ok: true, ficha: detalle(estado, eventos) })
  })
  await page.goto('/admin/')
  await expect(page.locator('[data-abrir="a1"]')).toBeVisible()
  await contrasteEnOscuro(page, 'lista del panel')
  await page.click('[data-abrir="a1"]')
  await expect(page.locator('[data-revision-titulo]')).toHaveText('Chipería Doña Rosa')
  await contrasteEnOscuro(page, 'revisión abierta')
  return sim
}

const sinDesborde = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)

test.describe('panel a 360 px', () => {
  test('Aprobar manda la acción y la revisión se recarga aprobada', async ({ page }) => {
    const sim = await armar(page, () => ({ status: 200, body: { ok: true }, estado: 'aprobada' }))
    await sinDesborde(page)
    await page.click('[data-accion="aprobar"]')
    await expect(page.locator('[data-aviso]')).toHaveText('Listo.')
    expect(sim.pedidos).toEqual([{ accion: 'aprobar' }])
    await expect(page.locator('[data-revision-estado]')).toContainText(/aprobada/i)
    await sinDesborde(page)
  })

  test('Pedir corrección manda el motivo y la nota', async ({ page }) => {
    const sim = await armar(page, () => ({ status: 200, body: { ok: true }, estado: 'correccion' }))
    await page.click('[data-motivo-de="correccion"] summary')
    await page.selectOption('#motivo-correccion', 'El logo no se ve bien')
    await page.fill('#nota-correccion', 'Mandá el logo en PNG, por favor.')
    await page.click('[data-form-motivo="correccion"] button[type="submit"]')
    await expect(page.locator('[data-aviso]')).toHaveText('Listo.')
    expect(sim.pedidos).toEqual([
      { accion: 'correccion', motivo: 'El logo no se ve bien', nota: 'Mandá el logo en PNG, por favor.' }
    ])
    await sinDesborde(page)
  })

  test('un 409 se muestra en el aviso y los botones vuelven a andar', async ({ page }) => {
    await armar(page, () => ({ status: 409, body: { ok: false, error: 'Ese nombre de link ya lo usa otra ficha.' } }))
    await page.click('[data-accion="aprobar"]')
    await expect(page.locator('[data-aviso]')).toContainText('Ese nombre de link ya lo usa otra ficha.')
    await expect(page.locator('[data-accion="aprobar"]')).toBeEnabled()
    await expect(page.locator('[data-revision-titulo]')).toHaveText('Chipería Doña Rosa')
  })

  test('Escribirle arma el link de wa.me con el número del contacto', async ({ page }) => {
    await armar(page, () => ({ status: 200, body: { ok: true } }))
    const href = await page.getAttribute('[data-escribirle]', 'href')
    expect(href).toMatch(/^https:\/\/wa\.me\/595981000000\?text=/)
    await sinDesborde(page)
  })
})
