import path from "node:path";

/**
 * Caminho de um arquivo enviado (PDF ou imagem) na pasta UPLOADS_DIR.
 * A pasta fica fora de public/ e só é servida por rotas que conferem permissão.
 * O nome deve ser validado por quem chama (sempre um UUID gerado pelo sistema).
 *
 * turbopackIgnore: a pasta é definida no .env em tempo de execução e não faz parte do código.
 * Sem a marcação, o build incluiria o projeto inteiro no pacote do servidor.
 */
export function caminhoEnviado(arquivo = "") {
  return path.resolve(/* turbopackIgnore: true */ process.env.UPLOADS_DIR || "uploads", arquivo);
}
