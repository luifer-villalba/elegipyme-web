-- Alta de pymes: fichas (públicas), privados (nunca se publican) y eventos (historial).
-- El build lee solo fichas con estado aprobada; privados no lo lee nunca.
CREATE TABLE fichas (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE,                 -- se asigna al aprobar
  estado TEXT NOT NULL DEFAULT 'recibida'
    CHECK (estado IN ('recibida', 'correccion', 'aprobada', 'rechazada')),
  socia INTEGER NOT NULL DEFAULT 0 CHECK (socia IN (0, 1)),
  verificada INTEGER NOT NULL DEFAULT 0 CHECK (verificada IN (0, 1)),
  nivel TEXT CHECK (nivel IN ('lista', 'completa', 'destacable')),
  datos TEXT NOT NULL CHECK (json_valid(datos) AND json_type(datos) = 'object'),
  creada TEXT NOT NULL DEFAULT (datetime('now')),
  actualizada TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (estado <> 'aprobada' OR slug IS NOT NULL)
);
CREATE INDEX fichas_por_estado ON fichas (estado, creada);
CREATE TABLE privados (
  ficha_id TEXT PRIMARY KEY REFERENCES fichas (id) ON DELETE CASCADE,
  datos TEXT NOT NULL CHECK (json_valid(datos))
);
CREATE TABLE eventos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ficha_id TEXT NOT NULL REFERENCES fichas (id) ON DELETE CASCADE,
  quien TEXT NOT NULL,
  accion TEXT NOT NULL,
  detalle TEXT CHECK (detalle IS NULL OR json_valid(detalle)),
  cuando TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX eventos_por_ficha ON eventos (ficha_id, cuando);
