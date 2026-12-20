-- Pedidos de cambio o baja: el dueño de un negocio pide que cambiemos o saquemos su ficha.
-- contacto (WhatsApp o email de quien pide) es privado: el build no lee esta tabla.
-- Nunca se guarda la IP: solo SHA-256 de una sal secreta más la IP.
CREATE TABLE pedidos (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  motivo TEXT NOT NULL CHECK (motivo IN ('cambio', 'baja', 'otro')),
  mensaje TEXT CHECK (mensaje IS NULL OR length(mensaje) <= 500),
  contacto TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'nuevo' CHECK (estado IN ('nuevo', 'atendido')),
  ip_hash TEXT,
  creado TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX pedidos_por_estado ON pedidos (estado, creado);
