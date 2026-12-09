import { upload } from "@vercel/blob/client";

const LIMITE_PDF = 20 * 1024 * 1024;

/**
 * Portal na Vercel (direto = true): envia o PDF escolhido do navegador direto ao Vercel Blob
 * e troca, no formulário, o arquivo pelo nome com que ele foi guardado (pdfEnviado/pdfNome).
 * Assim o formulário que vai ao servidor fica pequeno (a Vercel recusa requisições acima de 4,5 MB).
 * Instalação interna (direto = false): não faz nada; o PDF segue junto com o formulário, como antes.
 */
export async function prepararPdf(dados: FormData, direto: boolean) {
  const pdf = dados.get("pdf");
  if (!direto || !(pdf instanceof File) || pdf.size === 0) return;
  if (pdf.size > LIMITE_PDF) throw new Error("O PDF deve ter no máximo 20 MB.");
  const guardado = await upload(`${crypto.randomUUID()}.pdf`, pdf, {
    access: "private",
    handleUploadUrl: "/api/envio",
    contentType: "application/pdf",
    multipart: pdf.size > 5 * 1024 * 1024,
  });
  dados.delete("pdf");
  dados.set("pdfEnviado", guardado.pathname);
  dados.set("pdfNome", pdf.name);
}
