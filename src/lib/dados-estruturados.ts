/**
 * Dados estruturados (schema.org) para buscadores, no formato JSON-LD.
 * "<" vira <: um título com "</script>" não consegue fechar a tag nem inserir código.
 */
export function jsonLd(dados: Record<string, unknown>) {
  return JSON.stringify({ "@context": "https://schema.org", ...dados }).replace(/</g, "\\u003c");
}
