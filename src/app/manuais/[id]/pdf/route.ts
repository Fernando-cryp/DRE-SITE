import { consulta } from "@/db";
import { lerPdf } from "@/modules/tutoriais/arquivos";
import { porId } from "@/modules/manuais/servico";

/** PDF explicativo de um manual: público, como a página de Manuais. */
export async function GET(pedido: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const manual = /^\d{1,9}$/.test(id) ? await porId(consulta, Number(id)) : null;
  if (!manual?.pdfArquivo) return new Response("Arquivo não encontrado.", { status: 404 });
  try {
    const bytes = await lerPdf(manual.pdfArquivo);
    const modo = new URL(pedido.url).searchParams.has("baixar") ? "attachment" : "inline";
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${modo}; filename="manual.pdf"; filename*=UTF-8''${encodeURIComponent(manual.pdfNome ?? "manual.pdf")}`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (erro) {
    console.error("Falha ao ler o PDF do manual:", erro);
    return new Response("Arquivo indisponível.", { status: 404 });
  }
}
