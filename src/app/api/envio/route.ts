import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { usuarioAtual } from "@/lib/sessao";
import { usaBlob } from "@/lib/uploads";
import { LIMITE_PDF, NOME_PDF } from "@/modules/tutoriais/arquivos";

export const dynamic = "force-dynamic";

/**
 * Autoriza o navegador a enviar um PDF direto ao Vercel Blob (só no portal publicado na Vercel).
 * Motivo: na Vercel, uma requisição ao portal aceita no máximo 4,5 MB, e os PDFs vão até 20 MB.
 * Só quem edita manuais e tutoriais recebe a autorização, e ela vale para um único arquivo:
 * nome gerado pelo sistema (UUID.pdf), tipo PDF, até 20 MB, sem sobrescrever nada.
 * O formulário depois confere o conteúdo do arquivo antes de gravá-lo no banco.
 */
export async function POST(pedido: Request) {
  if (!usaBlob()) return Response.json({ error: "Envio direto desativado." }, { status: 404 });
  // Só pedidos feitos pelas páginas do próprio portal (mesmo endereço).
  const origem = pedido.headers.get("origin");
  const endereco = pedido.headers.get("x-forwarded-host") ?? pedido.headers.get("host");
  if (origem && (!URL.canParse(origem) || new URL(origem).host !== endereco)) return Response.json({ error: "Origem não permitida." }, { status: 403 });
  try {
    const resposta = await handleUpload({
      request: pedido,
      body: (await pedido.json()) as HandleUploadBody,
      onBeforeGenerateToken: async (pathname) => {
        const usuario = await usuarioAtual();
        if (!usuario || !(usuario.administrador || usuario.editorTic)) throw new Error("Sem permissão para enviar arquivos.");
        if (!NOME_PDF.test(pathname)) throw new Error("Nome de arquivo inválido.");
        return {
          allowedContentTypes: ["application/pdf"],
          maximumSizeInBytes: LIMITE_PDF,
          addRandomSuffix: false,
          allowOverwrite: false,
        };
      },
    });
    return Response.json(resposta);
  } catch (erro) {
    return Response.json({ error: erro instanceof Error ? erro.message : "Falha no envio." }, { status: 400 });
  }
}
