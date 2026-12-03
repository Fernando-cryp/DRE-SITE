import { consulta } from "@/db";
import { usuarioAtual } from "@/lib/sessao";
import { lerPdf } from "@/modules/tutoriais/arquivos";
import { podeEditar, porSlug } from "@/modules/tutoriais/servico";

export async function GET(pedido: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tutorial = await porSlug(consulta, slug, podeEditar(await usuarioAtual()));
  if (!tutorial?.pdfArquivo) return new Response("Arquivo não encontrado.", { status: 404 });
  try {
    const bytes = await lerPdf(tutorial.pdfArquivo);
    const modo = new URL(pedido.url).searchParams.has("baixar") ? "attachment" : "inline";
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${modo}; filename="manual.pdf"; filename*=UTF-8''${encodeURIComponent(tutorial.pdfNome ?? "manual.pdf")}`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (erro) {
    console.error("Falha ao ler o PDF:", erro);
    return new Response("Arquivo indisponível.", { status: 404 });
  }
}
