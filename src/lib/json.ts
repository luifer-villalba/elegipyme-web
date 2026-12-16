/** JSON para incrustar en <script>: sin "</script>" posible adentro. */
export function jsonEnHtml(valor: unknown): string {
  return JSON.stringify(valor).replace(/</g, '\\u003c')
}
