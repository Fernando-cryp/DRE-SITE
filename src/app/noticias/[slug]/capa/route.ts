import { consulta } from "@/db";
import { usuarioAtual } from "@/lib/sessao";
import { lerImagem } from "@/modules/noticias/arquivos";
import { podePublicar, porSlug } from "@/modules/noticias/servico";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const noticia = await porSlug(consulta, slug, podePublicar(await usuarioAtual()));
  if (!noticia?.capa) return new Response("Imagem não encontrada.", { status: 404 });
  try {
    const { bytes, tipo } = await lerImagem(noticia.capa);
    // Notícia pública: o endereço muda (?v=) quando a capa é trocada, então pode ficar em cache.
    // Rascunho ou agendada: nunca guardar em cache compartilhado.
    const cache = noticia.visivel ? "public, max-age=86400" : "private, no-store";
    return new Response(new Uint8Array(bytes), {
      headers: { "Content-Type": tipo, "Cache-Control": cache, "Content-Security-Policy": "default-src 'none'; sandbox" },
    });
  } catch (erro) {
    console.error("Falha ao ler a imagem:", erro);
    return new Response("Imagem indisponível.", { status: 404 });
  }
}
