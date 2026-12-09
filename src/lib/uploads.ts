import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, get, head, put } from "@vercel/blob";

/**
 * Onde ficam os arquivos enviados (PDFs e imagens).
 * - Com BLOB_READ_WRITE_TOKEN (portal na Vercel): no Vercel Blob, em um armazenamento PRIVADO.
 * - Sem ele (instalação interna): na pasta UPLOADS_DIR, como sempre.
 * Nos dois casos os arquivos só chegam ao navegador pelas rotas do portal, que conferem permissão.
 * O nome deve ser validado por quem chama (sempre um UUID gerado pelo sistema).
 */
export const usaBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

/**
 * Caminho de um arquivo enviado na pasta UPLOADS_DIR (só no modo em disco).
 *
 * turbopackIgnore: a pasta é definida no .env em tempo de execução e não faz parte do código.
 * Sem a marcação, o build incluiria o projeto inteiro no pacote do servidor.
 */
export function caminhoEnviado(arquivo = "") {
  return path.resolve(/* turbopackIgnore: true */ process.env.UPLOADS_DIR || "uploads", arquivo);
}

export async function gravarArquivo(arquivo: string, bytes: Uint8Array, tipo: string) {
  if (usaBlob()) {
    await put(arquivo, Buffer.from(bytes), { access: "private", contentType: tipo, addRandomSuffix: false, allowOverwrite: false });
    return;
  }
  await mkdir(caminhoEnviado(), { recursive: true });
  await writeFile(caminhoEnviado(arquivo), bytes);
}

export async function lerArquivo(arquivo: string): Promise<Buffer> {
  if (!usaBlob()) return readFile(caminhoEnviado(arquivo));
  const resposta = await get(arquivo, { access: "private" });
  if (!resposta || resposta.statusCode !== 200) throw new Error(`Arquivo não encontrado no Blob: ${arquivo}`);
  return Buffer.from(await new Response(resposta.stream).arrayBuffer());
}

/** Quando o arquivo chegou ao Blob (null fora do modo Blob ou se não existir). */
export async function dataDeEnvio(arquivo: string): Promise<Date | null> {
  if (!usaBlob()) return null;
  return (await head(arquivo).catch(() => null))?.uploadedAt ?? null;
}

export async function apagarArquivo(arquivo: string) {
  if (usaBlob()) await del(arquivo);
  else await unlink(caminhoEnviado(arquivo));
}
