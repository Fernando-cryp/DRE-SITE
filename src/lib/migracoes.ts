/** Arquivos .sql ainda não aplicados, em ordem numérica. */
export function migracoesPendentes(arquivos: string[], aplicadas: string[]): string[] {
  const feitas = new Set(aplicadas);
  return arquivos
    .filter((nome) => /^\d{4}_.+\.sql$/.test(nome) && !feitas.has(nome))
    .sort();
}
