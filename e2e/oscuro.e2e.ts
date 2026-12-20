import { expect, type Page, test } from '@playwright/test'
import { type ProblemaContraste, revisarContraste, tablaProblemas } from './apoyo/contraste'

// Modo oscuro (parte 9): contraste del texto en las pantallas clave, a 360 px, en oscuro y en claro.
// El oscuro es a elección (D-052): se prende con localStorage.tema = 'oscuro', como lo deja el botón del pie.
// Cada pantalla es un test. Los pasos 1 a 6 del alta, el festejo y /admin se miden en oscuro dentro
// de sus flujos (alta.e2e.ts y panel.e2e.ts, con contrasteEnOscuro), porque piden llenar el
// formulario, mandarlo o simular el API del panel.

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
  // Ficha estilo A con cinta, contacto al costado y "Otras pymes" con la tarjeta v2.
  { nombre: 'ficha estilo A', ruta: '/andres-giammarinaro' },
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

/** Antes de cada página, la elección guardada por el botón del pie. */
const elegirOscuro = (page: Page) =>
  page.addInitScript(() => {
    try {
      localStorage.setItem('tema', 'oscuro')
    } catch {
      // about:blank (setContent) no tiene localStorage.
    }
  })

test.describe('modo oscuro a 360 px', () => {
  test.beforeEach(({ page }) => elegirOscuro(page))

  const revisar =
    (p: Pantalla) =>
    async ({ page }: { page: Page }) => {
      await page.goto(p.ruta)
      await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro')
      if (p.preparar) await p.preparar(page)
      sinProblemas(await revisarContraste(page))
    }
  for (const p of PANTALLAS) test(`contraste: ${p.nombre}`, revisar(p))

  test('el fondo de la página es el papel oscuro', async ({ page }) => {
    await page.goto('/')
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(18, 16, 34)')
  })

  test('la cinta tinta pasa a superficie con borde, así no desaparece sobre el papel', async ({ page }) => {
    await page.goto('/')
    const cinta = page.locator('[data-bloque="cinta-rubros"] .cinta-tinta')
    const estilo = await cinta.evaluate((e) => {
      const c = getComputedStyle(e)
      return { fondo: c.backgroundColor, borde: c.borderTopWidth }
    })
    expect(estilo.fondo).toBe('rgb(28, 25, 48)')
    expect(estilo.borde).not.toBe('0px')
  })

  test('la barra del navegador acompaña: theme-color y color-scheme oscuros', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro')
    await expect(page.locator('meta[name="theme-color"]')).toHaveCount(1)
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#121022')
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'dark')
  })

  test('el detector marca texto oscuro sobre fondo oscuro', async ({ page }) => {
    await page.setContent(`
      <body style="background:#121022;margin:0">
        <p id="malo" style="color:#2A2257">Texto que no se lee</p>
        <p id="bueno" style="color:#F2F0FA">Texto que se lee</p>
        <h2 style="color:color-mix(in srgb, #5B2EEA 50%, transparent);font-size:30px">Mezcla</h2>
        <div style="background-image:linear-gradient(#000,#000)"><p style="color:#111">Sobre degradé oscuro</p></div>
        <div style="background:linear-gradient(#FFFFFF,#F2F0FA)"><p style="color:#EEEEEE">Sobre degradé claro</p></div>
        <div style="background:linear-gradient(160deg,#16132B,#F2F0FA)"><p style="color:#FFFFFF">Peor punta</p></div>
        <div style="background:linear-gradient(160deg,#16132B,#3B2C7A)"><p style="color:#FFFFFF">Degradé que se lee</p></div>
        <div style="background-image:url('data:image/gif;base64,R0lGODlhAQABAAAAACw=')"><p style="color:#121022">Sobre foto</p></div>
        <p aria-hidden="true" style="color:#121022">Oculto</p>
      </body>`)
    const problemas = await revisarContraste(page)
    expect(problemas.map((p) => p.texto)).toEqual([
      'Texto que no se lee',
      'Mezcla',
      'Sobre degradé oscuro',
      'Sobre degradé claro',
      'Peor punta'
    ])
    expect(problemas[1].minimo).toBe(3)
    expect(problemas[4].fondo).toBe('#F2F0FA')
  })
})

test.describe('modo claro', () => {
  test.use({ colorScheme: 'light' })

  // Las mismas pantallas en claro: el claro no puede cambiar ni perder contraste.
  const revisarClaro =
    (p: Pantalla) =>
    async ({ page }: { page: Page }) => {
      await page.goto(p.ruta)
      if (p.preparar) await p.preparar(page)
      const problemas = await revisarContraste(page)
      expect(problemas, `Texto con poco contraste en claro:\n${tablaProblemas(problemas)}`).toEqual([])
    }
  for (const p of PANTALLAS) test(`contraste en claro: ${p.nombre}`, revisarClaro(p))

  test('el fondo de la página sigue siendo el papel claro', async ({ page }) => {
    await page.goto('/')
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(250, 244, 238)')
  })
})

test.describe('el oscuro es a elección', () => {
  test.use({ colorScheme: 'dark' })

  test('con el sistema en oscuro y sin elección, el sitio arranca en claro', async ({ page }) => {
    await page.goto('/')
    expect(await page.locator('html').getAttribute('data-tema')).toBeNull()
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(250, 244, 238)')
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'light')
    await expect(page.locator('meta[name="theme-color"]')).toHaveCount(1)
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#FAF4EE')
  })

  test('el botón del pie prende el oscuro, sigue al navegar y vuelve a claro', async ({ page }) => {
    await page.goto('/sumate')
    const boton = page.locator('footer [data-tema-boton]')
    await expect(boton).toBeVisible()
    await expect(boton).not.toHaveAttribute('aria-pressed')
    await expect(boton).toHaveText(/Usar modo oscuro/)
    expect((await boton.boundingBox())?.height).toBeGreaterThanOrEqual(44)

    await boton.click()
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro')
    await expect(boton).toHaveText(/Usar modo claro/)
    expect((await boton.boundingBox())?.height).toBeGreaterThanOrEqual(44)
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#121022')
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'dark')
    expect(await page.evaluate(() => localStorage.getItem('tema'))).toBe('oscuro')

    await page.goto('/que-es')
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro')
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(18, 16, 34)')
    await expect(boton).toHaveText(/Usar modo claro/)

    await boton.click()
    expect(await page.locator('html').getAttribute('data-tema')).toBeNull()
    await expect(boton).toHaveText(/Usar modo oscuro/)
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#FAF4EE')
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'light')
    expect(await page.evaluate(() => localStorage.getItem('tema'))).toBe('claro')
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(250, 244, 238)')
  })

  test('al volver con "atrás" (bfcache) la página toma la elección nueva', async ({ page }) => {
    await page.goto('/sumate')
    await page.goto('/que-es')
    await page.locator('footer [data-tema-boton]').click()
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro')
    await page.goBack()
    await expect(page).toHaveURL(/\/sumate/)
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro')
    await expect(page.locator('footer [data-tema-boton]')).toHaveText(/Usar modo claro/)
  })

  test('con el oscuro elegido, el cartel se imprime en claro', async ({ page }) => {
    await elegirOscuro(page)
    await page.goto('/don-rubio-panificados/cartel')
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro')
    await page.emulateMedia({ media: 'print' })
    // --color-texto de claro (#16132B): sobre el papel blanco se lee.
    expect(await page.evaluate(() => getComputedStyle(document.body).color)).toBe('rgb(22, 19, 43)')
  })
})

test.describe('logo de la ronda', () => {
  const rellenoDe = (page: Page, donde: 'header' | 'footer') =>
    page
      .locator(`${donde} [data-logo] path`)
      .first()
      .evaluate((e) => getComputedStyle(e).fill)

  test('el logo del pie usa los colores de oscuro, en claro y en oscuro', async ({ page }) => {
    await page.goto('/')
    expect(await rellenoDe(page, 'footer')).toBe('rgb(240, 71, 58)')
    expect(await rellenoDe(page, 'header')).toBe('rgb(213, 43, 30)')
    await elegirOscuro(page)
    await page.goto('/')
    expect(await rellenoDe(page, 'header')).toBe('rgb(240, 71, 58)')
    expect(await rellenoDe(page, 'footer')).toBe('rgb(240, 71, 58)')
  })
})

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('no se ve el botón del modo oscuro', async ({ page }) => {
    await page.goto('/sumate')
    await expect(page.locator('footer [data-tema-boton]')).toHaveCount(1)
    await expect(page.locator('footer [data-tema-boton]')).toBeHidden()
  })
})
