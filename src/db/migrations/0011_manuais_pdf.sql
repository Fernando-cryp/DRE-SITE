-- PDF explicativo opcional em cada manual (mesmo armazenamento dos PDFs dos tutoriais).
ALTER TABLE manuais ADD COLUMN pdf_arquivo text;
ALTER TABLE manuais ADD COLUMN pdf_nome text;
