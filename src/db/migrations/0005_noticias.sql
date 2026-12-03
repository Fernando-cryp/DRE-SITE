ALTER TABLE usuarios ADD COLUMN editor_noticias boolean NOT NULL DEFAULT false;
CREATE TABLE categorias (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome text NOT NULL UNIQUE
);
INSERT INTO categorias (nome) VALUES ('Comunicados'), ('Formação'), ('Tecnologia');
CREATE TABLE noticias (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  titulo text NOT NULL,
  categoria_id integer NOT NULL REFERENCES categorias(id),
  texto text NOT NULL,
  capa text,
  publicada_em date NOT NULL,
  publicado boolean NOT NULL DEFAULT false,
  atualizado_por integer NOT NULL REFERENCES usuarios(id),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON noticias (publicada_em DESC);
