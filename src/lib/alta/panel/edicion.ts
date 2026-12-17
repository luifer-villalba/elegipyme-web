/**
 * Qué se puede editar desde el panel (D-024): textos y listas cortas. Lo demás (imágenes,
 * WhatsApp, horarios, cobertura) queda como lo cargó la pyme. Sin imports de Node: lo usa la isla.
 * Un campo vacío se borra de la ficha (nada de relleno).
 */
export interface CampoEditable {
  clave: string
  etiqueta: string
  tipo: 'texto' | 'parrafo' | 'lista'
}

export const CAMPOS_EDITABLES: readonly CampoEditable[] = [
  { clave: 'nombre', etiqueta: 'Nombre del negocio', tipo: 'texto' },
  { clave: 'frase', etiqueta: 'Frase corta', tipo: 'texto' },
  { clave: 'descripcion', etiqueta: 'Descripción', tipo: 'parrafo' },
  { clave: 'productos', etiqueta: 'Productos (uno por renglón)', tipo: 'lista' },
  { clave: 'masPedido', etiqueta: 'Lo más pedido (uno por renglón)', tipo: 'lista' },
  { clave: 'busca', etiqueta: 'Lo que busca comprar (uno por renglón)', tipo: 'lista' },
  { clave: 'comoPedir', etiqueta: 'Cómo pedir (un paso por renglón)', tipo: 'lista' },
  { clave: 'certificaciones', etiqueta: 'Certificaciones (una por renglón)', tipo: 'lista' },
  { clave: 'ciudad', etiqueta: 'Ciudad', tipo: 'texto' },
  { clave: 'barrio', etiqueta: 'Barrio', tipo: 'texto' },
  { clave: 'pedidoMinimo', etiqueta: 'Pedido mínimo', tipo: 'texto' },
  { clave: 'entrega', etiqueta: 'Tiempo de entrega', tipo: 'texto' },
  { clave: 'catalogo', etiqueta: 'Link al catálogo', tipo: 'texto' },
  { clave: 'web', etiqueta: 'Página web', tipo: 'texto' },
  { clave: 'emailPublico', etiqueta: 'Email para clientes', tipo: 'texto' }
]

/** El valor de un campo como lo muestra el formulario: listas en renglones. */
export function valorEnFormulario(datos: Record<string, unknown>, c: CampoEditable): string {
  const v = datos[c.clave]
  if (c.tipo === 'lista') return Array.isArray(v) ? v.filter((x) => typeof x === 'string').join('\n') : ''
  return typeof v === 'string' ? v : ''
}

/** Los datos de la ficha con lo que escribió el dueño encima. No valida: eso lo hace el servidor. */
export function aplicarEdicion(
  datos: Record<string, unknown>,
  valores: Record<string, string>
): Record<string, unknown> {
  const r: Record<string, unknown> = { ...datos }
  for (const c of CAMPOS_EDITABLES) {
    if (!(c.clave in valores)) continue
    const crudo = valores[c.clave] ?? ''
    const v =
      c.tipo === 'lista'
        ? crudo
            .split('\n')
            .map((x) => x.trim())
            .filter(Boolean)
        : crudo.trim()
    if ((Array.isArray(v) && v.length === 0) || v === '') delete r[c.clave]
    else r[c.clave] = v
  }
  return r
}
