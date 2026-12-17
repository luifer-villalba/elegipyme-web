import { describe, expect, it } from 'vitest'
import { seccionesVacias } from '../scripts/secciones-vacias.mjs'

const seccion = (id: string, cuerpo: string) =>
  `<section class="mt-10" aria-labelledby="${id}"><h2 id="${id}" class="x">Título <span>de ${id}</span></h2>${cuerpo}</section>`

describe('seccionesVacias', () => {
  it('sección con texto después del título: bien', () => {
    expect(seccionesVacias(seccion('a', '<ul><li>Pan</li></ul>'))).toEqual([])
  })
  it('solo el título: vacía', () => {
    expect(seccionesVacias(seccion('a', '  <div class="x"> </div>'))).toEqual(['a'])
  })
  it('la última sección también se mira', () => {
    expect(seccionesVacias(seccion('a', '<p>Hola</p>') + seccion('b', ''))).toEqual(['b'])
  })
  it('un ícono svg solo no es contenido', () => {
    expect(seccionesVacias(seccion('a', '<svg><title>Ícono</title><path d="M0"/></svg>'))).toEqual(['a'])
  })
  it('una imagen o una tabla sí son contenido', () => {
    expect(seccionesVacias(seccion('a', '<figure><img src="/x.png" alt=""></figure>'))).toEqual([])
    expect(seccionesVacias(seccion('a', '<table><tr><td></td></tr></table>'))).toEqual([])
  })
  it('un link o un botón con texto son contenido; vacíos, no', () => {
    expect(seccionesVacias(seccion('a', '<a href="/x">Ver</a>'))).toEqual([])
    expect(seccionesVacias(seccion('a', '<button type="button"><svg></svg>Copiar</button>'))).toEqual([])
    expect(seccionesVacias(seccion('a', '<a href="/x"><svg></svg></a><button></button>'))).toEqual(['a'])
  })
  it('comentarios y &nbsp; no cuentan', () => {
    expect(seccionesVacias(seccion('a', '<!-- nada --> &nbsp; '))).toEqual(['a'])
  })
  it('sección adentro de otra: cada una se mira con su propio cierre', () => {
    const html = seccion('a', `${seccion('b', '')}<p>Texto</p>`)
    expect(seccionesVacias(html)).toEqual(['b'])
  })
  it('lo que viene después del cierre no le cuenta a la sección', () => {
    expect(seccionesVacias(`${seccion('a', '')}<p>Afuera</p>`)).toEqual(['a'])
  })
  it('sección hidden (la llena una isla): no se mira; sin hidden, sí', () => {
    const html = '<section aria-labelledby="r" data-x hidden><h2 id="r">R</h2><ul></ul></section>'
    expect(seccionesVacias(html)).toEqual([])
    expect(seccionesVacias(html.replace(' hidden', ''))).toEqual(['r'])
  })
  it('secciones sin aria-labelledby no se miran', () => {
    expect(seccionesVacias('<section><h2>X</h2></section>')).toEqual([])
  })
})
