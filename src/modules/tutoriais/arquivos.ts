import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { caminhoEnviado } from "../../lib/uploads.ts";
import { ErroDeUso } from "../usuarios/servico.ts";

export const LIMITE_PDF = 20 * 1024 * 1024;
const pasta = () => caminhoEnviado();

/** O nome em disco é sempre gerado por nós; nunca usa o nome enviado. */
function caminho(arquivo: string) {
  if (!/^[0-9a-f-]{36}\.pdf$/.test(arquivo)) throw new Error("Nome de arquivo inválido.");
  return caminhoEnviado(arquivo);
}

export async function salvarPdf(bytes: Uint8Array) {
  if (bytes.length > LIMITE_PDF) throw new ErroDeUso("O PDF deve ter no máximo 20 MB.");
  if (Buffer.from(bytes.subarray(0, 5)).toString("latin1") !== "%PDF-") throw new ErroDeUso("O arquivo não é um PDF.");
  const arquivo = `${randomUUID()}.pdf`;
  await mkdir(pasta(), { recursive: true });
  await writeFile(caminho(arquivo), bytes);
  return arquivo;
}

export const lerPdf = (arquivo: string) => readFile(caminho(arquivo));

export async function apagarPdf(arquivo: string | null | undefined) {
  if (!arquivo) return;
  await unlink(caminho(arquivo)).catch((erro) => console.error("PDF não apagado:", erro.message));
}
