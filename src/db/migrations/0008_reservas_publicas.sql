-- Pedidos de reserva feitos sem login e aprovados por um administrador.
ALTER TABLE reservas ALTER COLUMN usuario_id DROP NOT NULL;
ALTER TABLE reservas
  ADD COLUMN nome text,
  ADD COLUMN contato text,
  ADD COLUMN codigo text,
  ADD COLUMN decidido_em timestamptz,
  ADD COLUMN decidido_por integer REFERENCES usuarios(id);

UPDATE reservas r SET nome = u.nome, contato = u.email, codigo = upper(substr(md5(random()::text || r.id::text), 1, 8))
  FROM usuarios u WHERE u.id = r.usuario_id;

ALTER TABLE reservas
  ALTER COLUMN nome SET NOT NULL,
  ALTER COLUMN contato SET NOT NULL,
  ALTER COLUMN codigo SET NOT NULL,
  ADD CONSTRAINT reservas_codigo_unico UNIQUE (codigo);

ALTER TABLE reservas DROP CONSTRAINT reservas_status_check;
ALTER TABLE reservas ADD CONSTRAINT reservas_status_check CHECK (status IN ('pendente', 'confirmado', 'recusado', 'cancelado'));
ALTER TABLE reservas ALTER COLUMN status SET DEFAULT 'pendente';
