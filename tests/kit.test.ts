import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import muestra from '../src/data/fichas-muestra.json'
import { type FichaGuardada, fichaGuardadaSchema } from '../src/lib/ficha/esquema'
import { aVista } from '../src/lib/ficha/vista'
import { imagenKit, llamadoKit, TAMANOS_KIT } from '../src/lib/portadas/kit'

const socio = aVista(fichaGuardadaSchema.parse((muestra as FichaGuardada[])[0]), 2026)

describe('kit al aprobar (EP-036)', () => {
  for (const tipo of ['instagram', 'estado'] as const) {
    it(`${tipo}: PNG del tamaño justo`, { timeout: 30000 }, async () => {
      const m = await sharp(await imagenKit(socio, tipo)).metadata()
      expect(m.format).toBe('png')
      expect([m.width, m.height]).toEqual([TAMANOS_KIT[tipo].ancho, TAMANOS_KIT[tipo].alto])
    })
  }

  it('el llamado dice WhatsApp solo si hay WhatsApp', () => {
    expect(llamadoKit(socio)).toBe('Escaneá y pedí por WhatsApp')
    expect(llamadoKit({ ...socio, telefono: undefined })).toBe('Escaneá y mirá lo que hacemos')
  })

  it('un nombre muy largo no rompe el dibujo', { timeout: 30000 }, async () => {
    const largo = { ...socio, nombre: 'Panificados y Confitería Doña Rosa de San Lorenzo e Hijos Sociedad Anónima' }
    expect((await sharp(await imagenKit(largo, 'instagram')).metadata()).height).toBe(1080)
  })
})
