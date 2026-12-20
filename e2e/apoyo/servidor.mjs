// Servidor de las pruebas E2E: compila con la clave de prueba de Turnstile, arma una D1 local
// nueva en .wrangler/e2e y levanta `wrangler pages dev` con D1 y R2 locales. Nada toca Cloudflare.
import { spawn, spawnSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { ESTADO, PUERTO, TURNSTILE } from './constantes.mjs'

const correr = (cmd, args, env = {}) => {
  const r = spawnSync(cmd, args, { stdio: 'inherit', env: { ...process.env, ...env } })
  if (r.status !== 0) process.exit(r.status ?? 1)
}

rmSync(ESTADO, { recursive: true, force: true })
if (!process.env.E2E_SIN_BUILD)
  correr('pnpm', ['build'], {
    PUBLIC_TURNSTILE_SITE_KEY: TURNSTILE.sitio,
    // Un formulario de pedido de prueba, para que el llamado final muestre "Publicar mi pedido".
    PEDIDO_FORM_URL: 'https://example.com/pedido'
  })
correr('pnpm', ['exec', 'wrangler', 'd1', 'migrations', 'apply', 'DB', '--local', '--persist-to', ESTADO])

const hijo = spawn(
  'pnpm',
  [
    'exec',
    'wrangler',
    'pages',
    'dev',
    'dist',
    '--port',
    String(PUERTO),
    '--persist-to',
    ESTADO,
    '--d1',
    'DB=91644225-ba1e-462e-9a87-50fc3f74e9fa',
    '--r2',
    'IMAGENES',
    '--binding',
    `TURNSTILE_SECRET=${TURNSTILE.secreto}`,
    '--binding',
    'SAL_IP=e2e',
    '--binding',
    'IMAGENES_URL=https://imagenes.e2e.test'
  ],
  { stdio: 'inherit' }
)
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => hijo.kill(s))
hijo.on('exit', (c) => process.exit(c ?? 0))
