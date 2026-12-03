CREATE TABLE reservas (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario_id integer NOT NULL REFERENCES usuarios(id),
  setor text NOT NULL,
  data date NOT NULL,
  inicio time NOT NULL,
  fim time NOT NULL,
  projetor boolean NOT NULL DEFAULT false,
  microfone boolean NOT NULL DEFAULT false,
  computador boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'confirmado' CHECK (status IN ('confirmado', 'cancelado')),
  criado_em timestamptz NOT NULL DEFAULT now(),
  cancelado_em timestamptz,
  cancelado_por integer REFERENCES usuarios(id),
  CHECK (fim > inicio),
  -- O banco impede duas reservas confirmadas no mesmo horário.
  CONSTRAINT sem_sobreposicao EXCLUDE USING gist (tsrange(data + inicio, data + fim) WITH &&) WHERE (status = 'confirmado')
);
CREATE INDEX ON reservas (data);
