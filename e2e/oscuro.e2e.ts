import { expect, type Page, test } from '@playwright/test'
import { type ProblemaContraste, revisarContraste, tablaProblemas } from './apoyo/contraste'

// Modo oscuro (parte 9): contraste del texto en las pantallas clave, a 360 px. Cada pantalla es un test.
// Los pasos 2 a 6 del alta, el festejo y /admin se revisaron con una corrida suelta (piden llenar el
// formulario, mandarlo o simular el API del panel): ver el reporte de T5 de la parte 9.

interface Pantalla {
  nombre: string
  ruta: string
  /** Lo que hay que hacer después de abrir la ruta y antes de medir. */
  preparar?: (page: Page) => Promise<void>
}

const PANTALLAS: Pantalla[] = [
  { nombre: 'inicio', ruta: '/' },
  {
    nombre: 'buscar joyas',
    ruta: '/buscar?q=joyas',
    preparar: async (page) => {
      await expect(page.locator('[data-resultados] li').first()).toBeVisible()
    }
  },
  { nombre: 'rubro alimentos', ruta: '/rubro/alimentos' },
  { nombre: 'sumate', ruta: '/sumate' },
  { nombre: 'cargar paso 0', ruta: '/sumate/cargar' },
  { nombre: 'qué es', ruta: '/que-es' },
  { nombre: 'ficha', ruta: '/don-rubio-panificados' },
  // Ficha de muestra con fotos, frase, marcas y "Armá tu pedido" (solo existe en el build local).
  { nombre: 'ficha con fotos', ruta: '/muestra-panificados-dona-rosa' },
  {
    nombre: 'cargar paso 1',
    ruta: '/sumate/cargar',
    preparar: async (page) => {
      await page.locator('[data-paso="0"] button[data-ir="1"]:not([data-guia-logo])').click()
      await page.click('[data-rubro="alimentos"]')
    }
  },
  {
    nombre: 'cargar paso 1 con errores',
    ruta: '/sumate/cargar',
    preparar: async (page) => {
      await page.locator('[data-paso="0"] button[data-ir="1"]:not([data-guia-logo])').click()
      await page.click('[data-paso="1"] [data-sig]')
      await expect(page.locator('#error-nombre')).not.toBeEmpty()
    }
  },
  { nombre: 'blog', ruta: '/blog' },
  { nombre: 'nota del blog', ruta: '/blog/como-encontrar-una-pyme' },
  { nombre: 'ciudades', ruta: '/ciudad/' },
  { nombre: 'ciudad', ruta: '/ciudad/asuncion' },
  { nombre: 'ciudad y rubro', ruta: '/ciudad/asuncion/alimentos' },
  { nombre: 'prensa', ruta: '/prensa' },
  { nombre: 'lo que compran', ruta: '/compran/' },
  { nombre: 'página que no existe', ruta: '/no-existe-esta-pagina' }
]

const sinProblemas = (problemas: ProblemaContraste[]) =>
  expect(problemas, `Texto con poco contraste en oscuro:\n${tablaProblemas(problemas)}`).toEqual([])

test.describe('modo oscuro a 360 px', () => {
  test.use({ colorScheme: 'dark' })

  const revisar =
    (p: Pantalla) =>
    async ({ page }: { page: Page }) => {
      await page.goto(p.ruta)
      if (p.preparar) await p.preparar(page)
      sinProblemas(await revisarContraste(page))
    }
  for (const p of PANTALLAS) test(`contraste: ${p.nombre}`, revisar(p))

  test('el fondo de la página es el papel oscuro', async ({ page }) => {
    await page.goto('/')
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(18, 16, 34)')
  })

  test('la barra del navegador acompaña: theme-color para claro y para oscuro', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('meta[name="theme-color"][media*="dark"]')).toHaveAttribute('content', '#121022')
    await expect(page.locator('meta[name="theme-color"][media*="light"]')).toHaveAttribute('content', '#F6F5FB')
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'light dark')
  })

  test('el detector marca texto oscuro sobre fondo oscuro', async ({ page }) => {
    await page.setContent(`
      <body style="background:#121022;margin:0">
        <p id="malo" style="color:#2A2257">Texto que no se lee</p>
        <p id="bueno" style="color:#F2F0FA">Texto que se lee</p>
        <h2 style="color:color-mix(in srgb, #5B2EEA 50%, transparent);font-size:30px">Mezcla</h2>
        <div style="background-image:linear-gradient(#000,#000)"><p style="color:#111">Sobre degradé</p></div>
        <p aria-hidden="true" style="color:#121022">Oculto</p>
      </body>`)
    const problemas = await revisarContraste(page)
    expect(problemas.map((p) => p.texto)).toEqual(['Texto que no se lee', 'Mezcla'])
    expect(problemas[1].minimo).toBe(3)
  })
})

test.describe('modo claro', () => {
  test.use({ colorScheme: 'light' })

  test('el fondo de la página sigue siendo el papel claro', async ({ page }) => {
    await page.goto('/')
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(246, 245, 251)')
  })
})
