CREATE TABLE ramais (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  setor text NOT NULL UNIQUE,
  numeros text NOT NULL
);

-- Lista informada pela equipe de TIC (somente setor e ramal). Editável em Gerenciar > Ramais.
INSERT INTO ramais (setor, numeros) VALUES
  ('Adiantamento / Verbas', '6823, 6824, 6826'),
  ('Alimentação Escolar', '6873, 6876'),
  ('Assessoria de Gabinete', '6801, 6802, 6870, 6871'),
  ('Assessoria Jurídica', '6838, 6840, 6939'),
  ('Bens Patrimoniais', '6836, 6837, 6855'),
  ('Compras e Aquisições', '6878, 6879, 6880'),
  ('Concessionárias', '6822'),
  ('Contabilidade', '6835'),
  ('Contratos', '6830, 6831'),
  ('Copa', '6811'),
  ('Demanda Escolar', '6815, 6820, 6821, 6872'),
  ('DICEU', '6875, 6877'),
  ('Escolas Particulares', '6920'),
  ('Expediente', '6810'),
  ('Parcerias', '6858, 6865, 6893'),
  ('Planejamento - DIAF', '6809, 6886, 6887, 6930'),
  ('Prédios e Equipamentos', '6847, 6848'),
  ('Recursos Humanos', '6813, 6816, 6817, 6841, 6844, 6852, 6853, 6878'),
  ('Supervisão Escolar', '6857, 6859, 6916'),
  ('Supervisão Técnica', '6861'),
  ('TEG', '6805, 6806, 6850'),
  ('TIC', '6803, 6804, 6889, 6890'),
  ('Vida Escolar', '6843, 6845, 6846');
