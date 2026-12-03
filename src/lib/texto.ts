/** Minúsculas e sem acentos, para comparar textos como a busca do banco (unaccent + ILIKE). */
const normalizar = (texto: string) => texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** O texto contém todas as palavras buscadas (no máximo 8, como nas buscas do banco). Termo vazio não combina. */
export function combinaBusca(texto: string, busca: string) {
  const palavras = normalizar(busca).split(/\s+/).filter(Boolean).slice(0, 8);
  const alvo = normalizar(texto);
  return palavras.length > 0 && palavras.every((p) => alvo.includes(p));
}
