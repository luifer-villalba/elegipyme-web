/** Respuesta JSON del panel: nunca se guarda en caché (trae datos privados). */
export const responder = (estado: number, cuerpo: object): Response =>
  new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  })
