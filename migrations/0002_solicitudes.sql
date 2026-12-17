-- Fase 1: lo que hace falta para recibir solicitudes del formulario.
-- chequeos: lo que revisa la Function al recibir (duplicados, celular, logo, padrón), para el panel.
ALTER TABLE fichas ADD COLUMN chequeos TEXT CHECK (chequeos IS NULL OR json_valid(chequeos));

-- envios: un renglón por solicitud recibida, para el límite por IP.
-- Nunca se guarda la IP: solo SHA-256 de una sal secreta más la IP.
CREATE TABLE envios (
  ip TEXT NOT NULL,
  cuando TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX envios_por_ip ON envios (ip, cuando);

-- padron: socias de Asomipymes, para cruzar "soy socia". El nombre va normalizado
-- (sin tildes, en minúscula). Se carga aparte; si está vacía, el chequeo dice "revisar".
CREATE TABLE padron (
  nombre TEXT NOT NULL,
  ruc TEXT
);
CREATE INDEX padron_por_nombre ON padron (nombre);
CREATE INDEX padron_por_ruc ON padron (ruc);
