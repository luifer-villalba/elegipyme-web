/**
 * Paso 5, contacto y cobro: WhatsApp de ventas con "Probar mi número", pagos,
 * factura, cómo pedir, desde qué año, redes, web y email público.
 */
import { corregirLink, leerWhatsapp } from '../../lib/alta/formulario/correcciones'
import { REDES, urlDeRed } from '../../data/redes'
import { limpiarEmail, urlWhatsApp } from '../../lib/ficha/limpieza'
import { type Contexto, casillas, type Pintable } from './controles'
import { leerAnio, pasosDePedido } from './horarios'

const ANIO = 'Escribí el año con cuatro números, como 2011.'

export function iniciarContacto(raiz: HTMLElement, ctx: Contexto): Pintable {
  const uno = <T extends Element = HTMLElement>(sel: string): T | null => raiz.querySelector<T>(sel)
  const todos = <T extends Element = HTMLElement>(sel: string): T[] => [...raiz.querySelectorAll<T>(sel)]

  // ---------- WhatsApp ----------
  const iWhatsapp = uno<HTMLInputElement>('#i-whatsapp')
  const guardado = uno('[data-whatsapp-guardado]')
  const probar = uno<HTMLAnchorElement>('[data-probar]')
  function leerNumero(marcar: boolean, guardar = true): void {
    const valor = iWhatsapp?.value ?? ''
    const r = valor.trim() ? leerWhatsapp(valor) : undefined
    if (guardar) ctx.poner('whatsapp', r?.ok ? r.valor : undefined)
    if (guardado) guardado.textContent = r?.ok ? `Lo vamos a guardar como ${r.mostrar}` : ''
    if (probar) {
      probar.hidden = !r?.ok
      if (r?.ok && r.valor?.whatsapp) probar.href = urlWhatsApp(r.valor.whatsapp, 'Hola, estoy probando mi número.')
    }
    if (marcar) ctx.error('whatsapp', r && !r.ok ? r.mensaje : '')
    if (guardar) ctx.cambio('whatsapp')
  }
  iWhatsapp?.addEventListener('input', () => leerNumero(false))
  iWhatsapp?.addEventListener('change', () => leerNumero(true))

  const pagos = casillas(raiz, 'pagos', ctx)

  // ---------- factura ----------
  const factura = todos<HTMLInputElement>('[data-factura]')
  for (const r of factura) {
    r.addEventListener('change', () => {
      ctx.poner('factura', r.value === 'si')
      ctx.cambio('factura')
    })
  }

  // ---------- cómo pedir ----------
  const pedir = todos<HTMLInputElement>('[data-como-pedir]')
  for (const input of pedir) {
    input.addEventListener('input', () => {
      ctx.poner('comoPedir', pasosDePedido(pedir.map((x) => x.value)))
      ctx.cambio('comoPedir')
    })
  }

  // ---------- desde qué año ----------
  const iDesde = uno<HTMLInputElement>('#i-desde')
  iDesde?.addEventListener('input', () => {
    const anio = leerAnio(iDesde.value)
    ctx.poner('desde', Number.isNaN(anio) ? undefined : anio)
    ctx.cambio('desde')
  })
  iDesde?.addEventListener('change', () => {
    const anio = leerAnio(iDesde.value)
    if (Number.isNaN(anio)) ctx.error('desde', ANIO)
    else ctx.validar('desde')
  })

  // ---------- redes, web y email ----------
  const redes = todos<HTMLInputElement>('[data-red]')
  function guardarRedes(marcar: boolean): void {
    const lista: { clave: string; nombre: string; url: string }[] = []
    let mal: string | undefined
    for (const input of redes) {
      const red = REDES.find((r) => r.clave === input.dataset.red)
      if (!red || !input.value.trim()) continue
      const url = urlDeRed(red, input.value)
      if (url) lista.push({ clave: red.clave, nombre: red.nombre, url })
      else mal ??= `No pudimos leer tu ${red.nombre}. Escribí tu usuario o pegá el link.`
    }
    ctx.poner('redes', lista)
    if (marcar) ctx.error('redes', mal ?? '')
    ctx.cambio('redes')
  }
  for (const input of redes) {
    input.addEventListener('input', () => guardarRedes(false))
    input.addEventListener('change', () => guardarRedes(true))
  }
  const iWeb = uno<HTMLInputElement>('#i-web')
  iWeb?.addEventListener('input', () => {
    ctx.poner('web', iWeb.value.trim() || undefined)
    ctx.cambio('web')
  })
  iWeb?.addEventListener('change', () => {
    const c = corregirLink(iWeb.value)
    iWeb.value = c.valor
    ctx.poner('web', c.valor || undefined)
    ctx.cambio('web')
    ctx.validar('web')
    if (c.aviso && c.valor) ctx.error('web', c.aviso, 'aviso')
  })
  const iEmail = uno<HTMLInputElement>('#i-emailPublico')
  iEmail?.addEventListener('input', () => {
    ctx.poner('emailPublico', iEmail.value.trim() || undefined)
    ctx.cambio('emailPublico')
  })
  iEmail?.addEventListener('change', () => {
    const limpio = limpiarEmail(iEmail.value)
    if (limpio) {
      iEmail.value = limpio
      ctx.poner('emailPublico', limpio)
    }
    ctx.cambio('emailPublico')
    ctx.validar('emailPublico')
  })

  return {
    pintar() {
      const f = ctx.ficha()
      if (iWhatsapp) {
        iWhatsapp.value = f.whatsapp?.mostrar ?? ''
        leerNumero(false, false)
      }
      pagos.pintar()
      // Un borrador de antes, sin el dato, arranca con "Sí" como uno nuevo.
      if (f.factura === undefined) {
        ctx.poner('factura', true)
        ctx.cambio('factura')
      }
      const da = ctx.ficha().factura !== false
      for (const r of factura) r.checked = (r.value === 'si') === da
      pedir.forEach((input, i) => {
        input.value = f.comoPedir?.[i] ?? ''
      })
      if (iDesde) iDesde.value = f.desde ? String(f.desde) : ''
      for (const input of redes) input.value = f.redes?.find((r) => r.clave === input.dataset.red)?.url ?? ''
      if (iWeb) iWeb.value = f.web ?? ''
      if (iEmail) iEmail.value = f.emailPublico ?? ''
      const plegado = uno<HTMLDetailsElement>('[data-campo="redes"]')
      if (plegado && (f.redes?.length || f.web || f.emailPublico)) plegado.open = true
    }
  }
}
