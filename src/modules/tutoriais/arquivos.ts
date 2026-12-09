import { randomUUID } from "node:crypto";
import { apagarArquivo, dataDeEnvio, gravarArquivo, lerArquivo, usaBlob } from "../../lib/uploads.ts";
import { ErroDeUso } from "../usuarios/servico.ts";

export const LIMITE_PDF = 20 * 1024 * 1024;
/** O nome guardado é sempre um UUID gerado pelo sistema; nunca usa o nome enviado. */
export const NOME_PDF = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/;

function validado(arquivo: string) {
  if (!NOME_PDF.test(arquivo)) throw new Error("Nome de arquivo inválido.");
  return arquivo;
}

function conferir(bytes: Uint8Array) {
  if (bytes.length > LIMITE_PDF) throw new ErroDeUso("O PDF deve ter no máximo 20 MB.");
  if (Buffer.from(bytes.subarray(0, 5)).toString("latin1") !== "%PDF-") throw new ErroDeUso("O arquivo não é um PDF.");
}

export async function salvarPdf(bytes: Uint8Array) {
  conferir(bytes);
  const arquivo = `${randomUUID()}.pdf`;
  await gravarArquivo(validado(arquivo), bytes, "application/pdf");
  return arquivo;
}

/**
 * PDF que o navegador já enviou direto ao Vercel Blob (portal na Vercel, onde o limite
 * de uma requisição é 4,5 MB). Faz as mesmas conferências de salvarPdf; se falhar, apaga.
 */
export async function adotarPdfEnviado(arquivo: string) {
  if (!usaBlob()) throw new ErroDeUso("Envie o PDF pelo formulário.");
  validado(arquivo);
  // Só um envio recente (feito agora pelo formulário): impede apontar para o PDF de outro item.
  const enviadoEm = await dataDeEnvio(arquivo);
  if (!enviadoEm || Date.now() - enviadoEm.getTime() > 60 * 60 * 1000)
    throw new ErroDeUso("O PDF não chegou ao servidor. Tente enviar de novo.");
  try {
    conferir(await lerArquivo(arquivo));
  } catch (erro) {
    await apagarPdf(arquivo);
    if (erro instanceof ErroDeUso) throw erro;
    throw new ErroDeUso("O PDF não chegou ao servidor. Tente enviar de novo.");
  }
  return arquivo;
}

/**
 * PDF de um formulário de gestão: enviado junto com o formulário (instalação interna)
 * ou já enviado pelo navegador ao Vercel Blob (campos pdfEnviado e pdfNome).
 */
export async function pdfDoFormulario(form: FormData) {
  const enviado = form.get("pdf");
  if (enviado instanceof File && enviado.size > 0) {
    if (enviado.size > LIMITE_PDF) throw new ErroDeUso("O PDF deve ter no máximo 20 MB.");
    return { arquivo: await salvarPdf(new Uint8Array(await enviado.arrayBuffer())), nome: enviado.name.slice(-120) };
  }
  const direto = form.get("pdfEnviado");
  if (typeof direto !== "string" || !direto) return undefined;
  const nome = String(form.get("pdfNome") ?? "").slice(-120) || "manual.pdf";
  return { arquivo: await adotarPdfEnviado(direto), nome };
}

export const lerPdf =(arquivo: string) => lerArquivo(validado(arquivo));

export async function apagarPdf(arquivo: string | null | undefined) {
  if (!arquivo) return;
  await apagarArquivo(validado(arquivo)).catch((erro) => console.error("PDF não apagado:", erro.message));
}
