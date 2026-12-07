-- Categoria opcional de cada manual (ex.: "SEI", "EOL: alunos e turmas"), para agrupar a página Manuais.
-- Só acrescenta o campo: os manuais já cadastrados ficam sem categoria e continuam aparecendo.
ALTER TABLE manuais ADD COLUMN categoria text NOT NULL DEFAULT '';
