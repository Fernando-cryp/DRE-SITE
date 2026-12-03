-- Cadastro feito pela própria pessoa: a conta só passa a valer depois da aprovação de um administrador.
ALTER TABLE usuarios ADD COLUMN aguardando_aprovacao boolean NOT NULL DEFAULT false;
CREATE INDEX ON reservas (usuario_id);
