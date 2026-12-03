ALTER TABLE usuarios ADD COLUMN editor_tic boolean NOT NULL DEFAULT false;
CREATE TABLE assuntos (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome text NOT NULL UNIQUE
);
INSERT INTO assuntos (nome) VALUES
  ('E-mail institucional'), ('Sistemas da SME'), ('Impressoras'), ('Rede e internet'), ('Computadores');
CREATE TABLE tutoriais (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  titulo text NOT NULL,
  assunto_id integer NOT NULL REFERENCES assuntos(id),
  conteudo text NOT NULL DEFAULT '',
  pdf_arquivo text,
  pdf_nome text,
  publicado boolean NOT NULL DEFAULT false,
  atualizado_por integer NOT NULL REFERENCES usuarios(id),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
