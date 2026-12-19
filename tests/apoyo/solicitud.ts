/** Una ficha y unos datos privados que pasan la solicitud, para las pruebas del alta. Inventados. */
import type { Ficha, Privado } from '../../src/lib/ficha/esquema'
import { parsearTelefono } from '../../src/lib/ficha/limpieza'

function tel(numero: string) {
  const t = parsearTelefono(numero)
  if (!t) throw new Error(`Teléfono de prueba inválido: ${numero}`)
  return t
}

export const fichaValida = (): Ficha => ({
  nombre: 'Panificados Doña Rosa',
  logo: 'https://img.test/logos/x.webp',
  frase: 'Pan casero y chipa para tu negocio',
  rubro: 'alimentos',
  productos: ['chipa', 'pan casero', 'tortas'],
  descripcion:
    'Hacemos pan, chipa y tortas desde hace quince años en Luque. Entregamos a almacenes y cafeterías todos los días.',
  vendeA: ['consumidor', 'empresas'],
  whatsapp: tel('0981 234 567'),
  atencion: ['envios'],
  ciudad: 'Luque',
  cobertura: { tipo: 'central' },
  factura: true
})

export const privadoValido = (): Privado => ({
  contactoNombre: 'Rosa Benítez',
  contactoCargo: 'dueno',
  contactoWhatsapp: tel('0981 234 567'),
  cedula: '1234567',
  esSocia: 'no',
  aceptaDatosReales: true,
  aceptaPublicacion: true
})
