import { describe, expect, it } from 'vitest'
import { emailAprobada, emailCorreccion, emailNueva, emailRecibida } from '../src/lib/alta/avisos/plantillas'

const sitio = { nombre: 'Entre Pymes', url: 'https://entrepymes.com.py/' }
const datos = {
  nombre: 'Chipería <script>alert(1)</script> & Hijos',
  rubro: 'alimentos',
  ciudad: 'Luque',
  frase: 'Chipa caliente',
  productos: ['Chipa', 'Sopa'],
  whatsapp: { whatsapp: '595981000000', llamar: '+595981000000', mostrar: '0981 000 000' }
}
const privado = {
  contactoNombre: 'Rosa Benítez',
  contactoCargo: 'dueno',
  contactoEmail: 'rosa@ejemplo.local',
  ruc: '80012345-6',
  cedula: '1234567',
  razonSocial: 'Rosa SRL',
  esSocia: 'si'
}
const chequeos = { duplicados: [], celular: false, logo: 'ok', socia: null }
const PROHIBIDAS =
  /soluciones|calidad|innovaci[oó]n|pasi[oó]n|a tu medida|l[ií]deres|comprometidos|verificado|garantizado|lo más buscado/i
const PRIVADOS = ['80012345-6', '1234567', 'Rosa SRL']

describe('emails de aviso', () => {
  const todos = [
    emailNueva({ id: 'abc', datos, privado, chequeos }, sitio),
    emailRecibida({ datos, privado }, sitio),
    emailCorreccion({ datos, privado, motivo: 'El logo se ve borroso', nota: 'Mandá uno más grande.' }, sitio),
    emailAprobada({ datos, privado, slug: 'chiperia-luque' }, sitio)
  ]

  it('escapan el HTML y no usan palabras prohibidas ni relleno', () => {
    for (const e of todos) {
      expect(e.html).not.toContain('<script>')
      expect(e.html).toContain('&lt;script&gt;')
      expect(e.html).toContain('&amp; Hijos')
      for (const t of [e.asunto, e.texto, e.html]) {
        expect(t).not.toMatch(PROHIBIDAS)
        expect(t).not.toMatch(/—|Sin datos|undefined|null/)
      }
    }
  })

  it('al dueño: datos privados, chequeos y link a la revisión', () => {
    const [nueva] = todos
    expect(nueva.asunto).toContain('Nueva ficha')
    for (const p of PRIVADOS) expect(nueva.texto).toContain(p)
    expect(nueva.texto).toContain('El WhatsApp no es un celular')
    expect(nueva.texto).toContain('https://entrepymes.com.py/admin#ficha=abc')
  })

  it('a la pyme: nunca RUC, cédula ni razón social', () => {
    for (const e of todos.slice(1))
      for (const p of PRIVADOS) {
        expect(e.texto).not.toContain(p)
        expect(e.html).not.toContain(p)
      }
  })

  it('recibida saluda por el primer nombre y no promete plazo', () => {
    const r = todos[1]
    expect(r.texto).toMatch(/^Hola, Rosa\./)
    expect(r.texto).not.toMatch(/\d+ (horas|días)/)
  })

  it('recibida no repite lo que escribió la persona ni arma links con lo suyo (no sirve para spam)', () => {
    const r = emailRecibida(
      {
        datos: {
          ...datos,
          frase: 'Ganaste un premio https://estafa.example/x',
          productos: ['https://estafa.example/y']
        },
        privado
      },
      sitio
    )
    expect(r.texto).not.toContain('estafa.example')
    expect(r.html).not.toContain('estafa.example')
  })

  it('solo los links del sitio quedan como <a>; los demás van como texto', () => {
    const n = emailNueva(
      { id: 'a1', datos: { ...datos, frase: 'Mirá https://estafa.example/x' }, privado, chequeos: null },
      sitio
    )
    expect(n.html).not.toContain('href="https://estafa.example')
    expect(n.html).toContain('href="https://entrepymes.com.py/admin#ficha=a1"')
  })

  it('corrección: motivo y nota; "Otro" no aparece', () => {
    expect(todos[2].texto).toContain('El logo se ve borroso. Mandá uno más grande.')
    expect(todos[2].texto).not.toContain('antes de publicarla')
    const otro = emailCorreccion({ datos, privado, motivo: 'Otro', nota: 'Falta el barrio.' }, sitio)
    expect(otro.texto).not.toMatch(/\bOtro\b/)
    expect(otro.texto).toContain('Falta el barrio.')
  })

  it('aprobada: link a la ficha, cartel y lo que le falta', () => {
    const a = todos[3]
    // El build tarda unos minutos después de aprobar: el email no promete que ya está en línea.
    expect(a.asunto).not.toMatch(/publicada/i)
    expect(a.texto).toContain('en unos minutos')
    expect(a.texto).toContain('https://entrepymes.com.py/chiperia-luque')
    expect(a.texto).toContain('https://entrepymes.com.py/chiperia-luque/cartel')
    expect(a.texto).toContain('https://entrepymes.com.py/chiperia-luque/instagram.png')
    expect(a.texto).toContain('https://entrepymes.com.py/chiperia-luque/estado.png')
    expect(a.texto).toMatch(/Le podés sumar:[^\n]*fotos/)
    const completa = emailAprobada(
      {
        datos: {
          ...datos,
          fotos: [{ url: 'https://x.local/1.webp' }],
          horarios: { lunes: [] },
          descripcion: 'Hacemos chipa.',
          redes: [{ red: 'instagram', url: 'https://instagram.com/x' }]
        },
        privado,
        slug: 'chiperia-luque'
      },
      sitio
    )
    expect(completa.texto).not.toContain('Le podés sumar')
  })

  it('sin nombre de contacto saluda con "Hola."', () => {
    const r = emailRecibida({ datos, privado: { ...privado, contactoNombre: '' } }, sitio)
    expect(r.texto).toMatch(/^Hola\./)
  })
})
