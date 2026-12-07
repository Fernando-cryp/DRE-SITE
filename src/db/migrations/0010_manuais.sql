-- Manuais: links de acesso às ferramentas usadas na DRE (EOL, SED...). Editável em Gestão > Manuais.
-- Começa vazia: os endereços oficiais são cadastrados pela equipe de TIC.
CREATE TABLE manuais (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome text NOT NULL,
  descricao text NOT NULL DEFAULT '',
  endereco text NOT NULL,
  -- Caixa de e-mail de atendimento da ferramenta (opcional, para quando existir).
  email text NOT NULL DEFAULT '',
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX ON manuais (lower(nome));
