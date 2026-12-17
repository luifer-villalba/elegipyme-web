-- Fase 1C: panel del dueño.
-- "Pendiente de publicar" no es un estado: es una ficha aprobada (o editada) que todavía no
-- llegó al sitio porque el Deploy Hook no respondió bien. La pone en 1 el panel y en 0 el hook.
ALTER TABLE fichas ADD COLUMN publicar_pendiente INTEGER NOT NULL DEFAULT 0
  CHECK (publicar_pendiente IN (0, 1));
CREATE INDEX fichas_por_publicar ON fichas (publicar_pendiente);
