import { describe, expect, it } from 'vitest'
import {
  CAMPOS_PRIVADOS,
  faltaFactura,
  faltaMotivoSinFactura,
  faltantesDeSolicitud,
  fichaGuardadaSchema,
  fichaSchema,
  faltaCargo,
  privadoSchema,
  solicitudSchema
} from '../src/lib/ficha/esquema'
import { parsearTelefono } from '../src/lib/ficha/limpieza'

const solicitudValida = {
  nombre: 'Panificados Doña Rosa',
  logo: 'https://ejemplo.com/logo.png',
  frase: 'Pan casero y chipa para tu negocio',
  rubro: 'alimentos',
  productos: ['chipa', 'pan casero', 'tortas'],
  descripcion:
    'Hacemos pan, chipa y tortas desde hace quince años en Luque. Entregamos a almacenes y cafeterías todos los días.',
  vendeA: ['consumidor', 'empresas'],
  whatsapp: parsearTelefono('0981 234 567'),
  atencion: ['local'],
  ciudad: 'Luque',
  cobertura: { tipo: 'central' },
  factura: true
}

const privadoValido = {
  esDueno: true,
  contactoNombre: 'Rosa Benítez',
  contactoCargo: 'dueno',
  contactoWhatsapp: parsearTelefono('0981 234 567'),
  esSocia: 'si',
  aceptaDatosReales: true,
  aceptaPublicacion: true
}

/** Rutas de los problemas de un parse fallido. */
function rutas(r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }): string[] {
  return (r.error?.issues ?? []).map((i) => i.path.join('.'))
}

describe('solicitudSchema', () => {
  it('acepta una solicitud completa', () => {
    expect(solicitudSchema.safeParse(solicitudValida).success).toBe(true)
  })

  it('pide si da factura (Sí o No) con una regla aparte; sin el dato no pasa el alta', () => {
    expect(faltaFactura({})).toEqual({ campo: 'factura', mensaje: 'Contanos si das factura.' })
    expect(faltaFactura({ factura: false })).toBeUndefined()
    expect(faltaFactura({ factura: true })).toBeUndefined()
    expect(solicitudSchema.safeParse({ ...solicitudValida, factura: false }).success).toBe(true)
  })

  it('una ficha de antes, sin factura, sigue pasando la solicitud (no se toca)', () => {
    const { factura: _, ...sinFactura } = solicitudValida
    expect(solicitudSchema.safeParse(sinFactura).success).toBe(true)
    expect(faltantesDeSolicitud({}).map((e) => e.campo)).not.toContain('factura')
  })

  it('sin logo no pasa', () => {
    const { logo: _, ...sinLogo } = solicitudValida
    const r = solicitudSchema.safeParse(sinLogo)
    expect(r.success).toBe(false)
    expect(rutas(r)).toContain('logo')
  })

  it('la frase tiene como mucho 90 letras', () => {
    const r = solicitudSchema.safeParse({ ...solicitudValida, frase: 'a'.repeat(91) })
    expect(rutas(r)).toContain('frase')
  })

  it('pide de 3 a 12 productos; 13 no pasa ni en la ficha guardada', () => {
    expect(solicitudSchema.safeParse({ ...solicitudValida, productos: ['a', 'b'] }).success).toBe(false)
    const trece = Array.from({ length: 13 }, (_, i) => `producto ${i}`)
    expect(fichaSchema.safeParse({ ...solicitudValida, productos: trece }).success).toBe(false)
  })

  it('una descripción de 79 letras no alcanza para la solicitud, pero sí para la ficha guardada', () => {
    const corta = { ...solicitudValida, descripcion: 'a'.repeat(79) }
    expect(solicitudSchema.safeParse(corta).success).toBe(false)
    expect(fichaSchema.safeParse(corta).success).toBe(true)
  })

  it('vende a alguien: vendeA no puede estar vacío', () => {
    expect(solicitudSchema.safeParse({ ...solicitudValida, vendeA: [] }).success).toBe(false)
  })

  it('el WhatsApp de ventas tiene que ser un celular', () => {
    const r = solicitudSchema.safeParse({ ...solicitudValida, whatsapp: parsearTelefono('021 123 456') })
    expect(r.success).toBe(false)
    const issue = r.error?.issues.find((i) => i.path.join('.') === 'whatsapp')
    expect(issue?.message).toContain('celular')
  })

  it('cobertura por ciudades pide la lista', () => {
    expect(solicitudSchema.safeParse({ ...solicitudValida, cobertura: { tipo: 'ciudades' } }).success).toBe(false)
    expect(
      solicitudSchema.safeParse({ ...solicitudValida, cobertura: { tipo: 'ciudades', ciudades: ['Luque'] } }).success
    ).toBe(true)
  })

  it('un horario que abre y cierra a la misma hora no pasa', () => {
    const r = fichaSchema.safeParse({ ...solicitudValida, horarios: { lu: [{ abre: '19:00', cierra: '19:00' }] } })
    expect(r.success).toBe(false)
  })

  it('un horario que cierra después de la medianoche (18:00 a 02:00) pasa', () => {
    const r = fichaSchema.safeParse({ ...solicitudValida, horarios: { vi: [{ abre: '18:00', cierra: '02:00' }] } })
    expect(r.success).toBe(true)
  })

  it('un horario común (08:00 a 17:00) sigue pasando', () => {
    const r = fichaSchema.safeParse({ ...solicitudValida, horarios: { lu: [{ abre: '08:00', cierra: '17:00' }] } })
    expect(r.success).toBe(true)
  })

  it('los rubros secundarios no repiten el principal y son como mucho 2', () => {
    expect(fichaSchema.safeParse({ ...solicitudValida, rubrosSecundarios: ['alimentos'] }).success).toBe(false)
    expect(fichaSchema.safeParse({ ...solicitudValida, rubro: 'no-existe' }).success).toBe(false)
  })
})

describe('fichaSchema', () => {
  it('los links son solo https: ni javascript:, ni data:, ni http:', () => {
    const con = (web: string) => fichaSchema.safeParse({ nombre: 'Algo', rubro: 'alimentos', web }).success
    expect(con('https://algo.com.py')).toBe(true)
    expect(con('javascript:alert(1)')).toBe(false)
    expect(con('data:text/html,hola')).toBe(false)
    expect(con('http://algo.com.py')).toBe(false)
  })

  it('solo exige nombre y rubro', () => {
    expect(fichaSchema.safeParse({ nombre: 'Algo', rubro: 'alimentos' }).success).toBe(true)
    expect(fichaSchema.safeParse({ nombre: 'Algo' }).success).toBe(false)
  })

  it('fichaGuardadaSchema envuelve la ficha con id, slug y marcas', () => {
    const guardada = {
      id: 'ej-1',
      slug: 'algo',
      socia: true,
      verificada: false,
      nivel: null,
      datos: { nombre: 'Algo', rubro: 'alimentos' }
    }
    expect(fichaGuardadaSchema.safeParse(guardada).success).toBe(true)
    expect(fichaGuardadaSchema.safeParse({ ...guardada, nivel: 'genial' }).success).toBe(false)
  })
})

describe('privadoSchema', () => {
  it('ya no pide RUC ni cédula (D-053), pero si vienen se revisan', () => {
    expect(privadoSchema.safeParse(privadoValido).success).toBe(true)
    expect(privadoSchema.safeParse({ ...privadoValido, ruc: '80012345-6', cedula: '1234567' }).success).toBe(true)
    expect(privadoSchema.safeParse({ ...privadoValido, ruc: '80012345' }).success).toBe(false)
  })

  it('las dos casillas tienen que estar marcadas', () => {
    expect(privadoSchema.safeParse({ ...privadoValido, aceptaPublicacion: false }).success).toBe(false)
  })

  it('el motivo sin factura va de 10 a 200 letras y es opcional', () => {
    expect(privadoSchema.safeParse({ ...privadoValido, motivoSinFactura: 'a'.repeat(9) }).success).toBe(false)
    expect(privadoSchema.safeParse({ ...privadoValido, motivoSinFactura: `   ${'a'.repeat(9)}   ` }).success).toBe(
      false
    )
    expect(privadoSchema.safeParse({ ...privadoValido, motivoSinFactura: 'a'.repeat(10) }).success).toBe(true)
    expect(privadoSchema.safeParse({ ...privadoValido, motivoSinFactura: 'a'.repeat(200) }).success).toBe(true)
    expect(privadoSchema.safeParse({ ...privadoValido, motivoSinFactura: 'a'.repeat(201) }).success).toBe(false)
  })

  it('"¿Es tu negocio?" es obligatoria; quien la conoce no cuenta qué es en el negocio (T4)', () => {
    const { esDueno: _esDueno, ...sinDueno } = privadoValido
    expect(rutas(privadoSchema.safeParse(sinDueno))).toEqual(['esDueno'])
    expect(privadoSchema.safeParse({ ...privadoValido, esDueno: 'si' }).success).toBe(false)
    const { contactoCargo: _cargo, ...sinCargo } = privadoValido
    expect(privadoSchema.safeParse({ ...sinCargo, esDueno: false }).success).toBe(true)
    expect(faltaCargo({ ...sinCargo, esDueno: false })).toBeUndefined()
    expect(faltaCargo({ ...sinCargo, esDueno: true })?.campo).toBe('contactoCargo')
    expect(faltaCargo(privadoValido)).toBeUndefined()
  })

  it('sus claves son exactamente CAMPOS_PRIVADOS', () => {
    expect(Object.keys(privadoSchema.shape).sort()).toEqual([...CAMPOS_PRIVADOS].sort())
  })

  it('ninguna clave privada existe en la ficha pública', () => {
    for (const clave of CAMPOS_PRIVADOS) expect(Object.keys(fichaSchema.shape)).not.toContain(clave)
  })
})

describe('faltaMotivoSinFactura', () => {
  const motivo = 'Recién empiezo y todavía no tengo timbrado.'
  const error = { campo: 'motivoSinFactura', mensaje: 'Contanos por qué no das factura.' }

  it('con Sí no pide motivo', () => {
    expect(faltaMotivoSinFactura({ factura: true }, {})).toBeUndefined()
    expect(faltaMotivoSinFactura({ factura: true }, { motivoSinFactura: motivo })).toBeUndefined()
  })

  it('con No y el motivo escrito, no falta nada', () => {
    expect(faltaMotivoSinFactura({ factura: false }, { motivoSinFactura: motivo })).toBeUndefined()
  })

  it('con No y sin motivo, lo pide', () => {
    expect(faltaMotivoSinFactura({ factura: false }, {})).toEqual(error)
    expect(faltaMotivoSinFactura({ factura: false }, { motivoSinFactura: '   ' })).toEqual(error)
  })
})

describe('imágenes locales de muestra', () => {
  const local = '/muestra/dona-rosa-logo.svg'

  it('fichaSchema acepta una ruta de muestra y rechaza otras', () => {
    expect(fichaSchema.safeParse({ ...solicitudValida, logo: local }).success).toBe(true)
    expect(fichaSchema.safeParse({ ...solicitudValida, logo: '/otra/x.svg' }).success).toBe(false)
    expect(fichaSchema.safeParse({ ...solicitudValida, logo: '/muestra/../x.svg' }).success).toBe(false)
  })

  it('solicitudSchema pide subir de nuevo la imagen local', () => {
    const logo = solicitudSchema.safeParse({ ...solicitudValida, logo: local })
    expect(logo.error?.issues.find((i) => i.path.join('.') === 'logo')?.message).toBe('Subí la imagen de nuevo.')
    const foto = solicitudSchema.safeParse({ ...solicitudValida, fotos: [{ url: local }] })
    expect(foto.error?.issues.find((i) => i.path.join('.') === 'fotos.0.url')?.message).toBe('Subí la imagen de nuevo.')
  })

  it('un link de imagen mal escrito da el mensaje claro', () => {
    const msg = 'Tiene que ser un link que empiece con https://'
    for (const malo of ['foo', 'http://x.com']) {
      const r = fichaSchema.safeParse({ ...solicitudValida, logo: malo })
      expect(r.error?.issues.find((i) => i.path.join('.') === 'logo')?.message).toBe(msg)
    }
  })

  it('portada y foto de detrás locales piden subir de nuevo; png y webp pasan', () => {
    const portada = solicitudSchema.safeParse({ ...solicitudValida, portada: '/muestra/a-b.png' })
    expect(portada.error?.issues.find((i) => i.path.join('.') === 'portada')?.message).toBe('Subí la imagen de nuevo.')
    const detras = solicitudSchema.safeParse({
      ...solicitudValida,
      detras: { nombre: 'Ana', foto: '/muestra/a-b.webp' }
    })
    expect(detras.error?.issues.find((i) => i.path.join('.') === 'detras.foto')?.message).toBe(
      'Subí la imagen de nuevo.'
    )
    for (const ext of ['png', 'webp']) {
      expect(fichaSchema.safeParse({ ...solicitudValida, logo: `/muestra/a-b.${ext}` }).success).toBe(true)
    }
  })

  it('web sigue aceptando solo https', () => {
    expect(fichaSchema.safeParse({ ...solicitudValida, web: '/muestra/x.svg' }).success).toBe(false)
  })
})
