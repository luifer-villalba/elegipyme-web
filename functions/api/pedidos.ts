/**
 * Cloudflare Pages Function: POST /api/pedidos.
 * Adaptador fino: arma las dependencias con los bindings y le pasa el pedido a recibirPedido.
 * Usa los mismos bindings que /api/solicitudes: DB, TURNSTILE_SECRET y SAL_IP.
 */
import { verificadorTurnstile } from '../../src/lib/alta/controles'
import type { BaseD1 } from '../../src/lib/alta/tipos'
import { recibirPedido } from '../../src/lib/pedidos/recibir'

interface Entorno {
  DB?: BaseD1
  TURNSTILE_SECRET?: string
  SAL_IP?: string
}

export const onRequestPost = ({ request, env }: { request: Request; env: Entorno }): Promise<Response> =>
  // Sin sal no se guarda ningún hash de IP: se responde como si faltara la base.
  recibirPedido(request, {
    db: env.SAL_IP ? env.DB : undefined,
    verificarTurnstile: verificadorTurnstile(env.TURNSTILE_SECRET),
    sal: env.SAL_IP ?? '',
    ahora: () => new Date(),
    nuevoId: () => crypto.randomUUID()
  })
