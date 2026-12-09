import { randomUUID } from "node:crypto";
import { apagarArquivo, gravarArquivo, lerArquivo } from "../../lib/uploads.ts";
import { ErroDeUso } from "../usuarios/servico.ts";

export const LIMITE_IMAGEM = 5 * 1024 * 1024;
const TIPOS = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

function validado(arquivo: string) {
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(arquivo)) throw new Error("Nome de arquivo inválido.");
  return arquivo;
}

/** O tipo vem do conteúdo do arquivo, nunca do nome. SVG não é aceito. */
function extensao(b: Buffer) {
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "jpg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "webp";
  return null;
}

export async function salvarImagem(bytes: Uint8Array) {
  if (bytes.length > LIMITE_IMAGEM) throw new ErroDeUso("A imagem deve ter no máximo 5 MB.");
  const tipo = extensao(Buffer.from(bytes));
  if (!tipo) throw new ErroDeUso("Envie uma imagem JPG, PNG ou WEBP.");
  const arquivo = `${randomUUID()}.${tipo}`;
  await gravarArquivo(validado(arquivo), bytes, TIPOS[tipo]);
  return arquivo;
}

export async function lerImagem(arquivo: string) {
  const bytes = await lerArquivo(validado(arquivo));
  return { bytes, tipo: TIPOS[arquivo.split(".").pop() as keyof typeof TIPOS] };
}

export async function apagarImagem(arquivo: string | null | undefined) {
  if (!arquivo) return;
  await apagarArquivo(validado(arquivo)).catch((erro) => console.error("Imagem não apagada:", erro.message));
}
