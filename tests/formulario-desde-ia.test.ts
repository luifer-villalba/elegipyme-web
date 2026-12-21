import { describe, expect, it } from 'vitest'
import { enumerar, extraerJson, leerRespuestaIa, PROMPT_IA } from '../src/lib/alta/formulario/desde-ia'
import { RUBROS } from '../src/data/rubros'

const RESPUESTA = `¡Listo! Acá tenés tu ficha:

\`\`\`json
{
  "nombre": "Panadería Doña Rosa",
  "rubro": "alimentos",
  "frase": "Chipa y pan casero todos los días",
  "productos": ["Chipa", "Pan casero", "Sopa paraguaya"],
  "descripcion": "Hacemos chipa y pan casero desde hace veinte años en San Lorenzo, con receta de la abuela y horno a leña.",
  "vendeA": ["consumidor", "empresas"],
  "ciudad": "San Lorenzo",
  "cobertura": "central",
  "horarios": { "lu": [{ "abre": "06:00", "cierra": "12:00" }] },
  "direccion": "Mcal. Estigarribia 123",
  "whatsapp": "0981 234 567",
  "pagos": ["efectivo", "qr"],
  "factura": true,
  "desde": "2005",
  "instagram": "@donarosa",
  "ruc": "1234567-8",
  "contactoNombre": "Rosa"
}
\`\`\`

¡Éxitos con tu negocio!`

describe('que te ayude tu IA a completar', () => {
  it('lee el JSON aunque venga con texto alrededor', () => {
    const l = leerRespuestaIa(RESPUESTA)
    expect(l?.ficha.nombre).toBe('Panadería Doña Rosa')
    expect(l?.ficha.rubro).toBe('alimentos')
    expect(l?.ficha.cobertura).toEqual({ tipo: 'central' })
    expect(l?.ficha.direccion).toEqual({ texto: 'Mcal. Estigarribia 123' })
    expect(l?.ficha.whatsapp?.whatsapp).toBe('595981234567')
    expect(l?.ficha.desde).toBe(2005)
    expect(l?.ficha.redes).toEqual([
      { clave: 'instagram', nombre: 'Instagram', url: 'https://www.instagram.com/donarosa' }
    ])
    expect(l?.descartados).toEqual([])
  })

  it('nunca carga datos privados aunque la IA los mande', () => {
    const l = leerRespuestaIa(RESPUESTA)
    expect(l?.ficha).not.toHaveProperty('ruc')
    expect(l?.ficha).not.toHaveProperty('contactoNombre')
  })

  it('lee un JSON suelto, sin bloque de código, y con comillas de celular', () => {
    expect(leerRespuestaIa('{ “nombre”: “Ferretería Central” }')?.ficha.nombre).toBe('Ferretería Central')
  })

  it('descarta lo que no sirve y avisa cuál fue', () => {
    const l = leerRespuestaIa(
      JSON.stringify({
        nombre: 'Taller Gómez',
        rubro: 'mecanica',
        horarios: { lu: [{ abre: '8', cierra: 'tarde' }] },
        whatsapp: '021 555 444'
      })
    )
    expect(l?.ficha).toEqual({ nombre: 'Taller Gómez' })
    expect(l?.cargados).toEqual(['el nombre'])
    expect(l?.descartados).toEqual(['el rubro', 'los horarios', 'el WhatsApp'])
  })

  it('de una lista se queda con lo que vale', () => {
    const l = leerRespuestaIa(JSON.stringify({ pagos: ['efectivo', 'cheque', 'qr'], productos: Array(15).fill('Pan') }))
    expect(l?.ficha.pagos).toEqual(['efectivo', 'qr'])
    expect(l?.ficha.productos).toHaveLength(12)
  })

  it('no repite el rubro principal en los otros rubros', () => {
    const l = leerRespuestaIa(JSON.stringify({ rubro: 'joyas', rubrosSecundarios: ['joyas', 'ropa'] }))
    expect(l?.ficha.rubrosSecundarios).toEqual(['ropa'])
  })

  it('sin JSON no lee nada', () => {
    expect(leerRespuestaIa('Hola, ¿cómo te puedo ayudar?')).toBeUndefined()
    expect(extraerJson('{ roto')).toBeUndefined()
    expect(extraerJson('[1, 2]')).toBeUndefined()
  })

  it('el prompt lista todos los rubros y no pide datos privados', () => {
    for (const r of RUBROS) expect(PROMPT_IA).toContain(r.slug)
    expect(PROMPT_IA).not.toMatch(/"(ruc|cedula|contacto\w*)"/i)
  })

  it('arma la lista del aviso', () => {
    expect(enumerar(['el nombre'])).toBe('el nombre')
    expect(enumerar(['el nombre', 'la ciudad', 'los horarios'])).toBe('el nombre, la ciudad y los horarios')
  })
})
