import type { Metadata } from "next";
import Link from "next/link";
import { Icone } from "@/components/Icones";
import { CartaoNoticia, DestaqueNoticia } from "@/components/Noticia";
import { Paginacao } from "@/components/Paginacao";
import { Titulo } from "@/components/Titulo";
import { consulta } from "@/db";
import { usuarioAtual } from "@/lib/sessao";
import { listarCategorias, pagina as paginaDeNoticias, podePublicar } from "@/modules/noticias/servico";

export const dynamic = "force-dynamic";

type Busca = { categoria?: string; q?: string; pagina?: string };

export async function generateMetadata({ searchParams }: { searchParams: Promise<Busca> }): Promise<Metadata> {
  const { q, pagina, categoria } = await searchParams;
  return {
    title: "Notícias",
    description: "Comunicados, informes e novidades da DRE Pirituba/Jaraguá.",
    alternates: { canonical: "/noticias" },
    // Resultados de busca e páginas filtradas não devem ser indexados como páginas próprias.
    robots: q || pagina || categoria ? { index: false, follow: true } : undefined,
  };
}

export default async function Noticias({ searchParams }: { searchParams: Promise<Busca> }) {
  const parametros = await searchParams;
  const busca = String(parametros.q ?? "").trim().slice(0, 100);
  const pedida = Number.parseInt(String(parametros.pagina ?? "1"), 10);
  const categorias = await listarCategorias(consulta);
  const escolhida = categorias.find((c) => String(c.id) === parametros.categoria);
  const [resultado, usuario] = await Promise.all([
    paginaDeNoticias(consulta, { categoriaId: escolhida?.id, busca, pagina: pedida }),
    usuarioAtual(),
  ]);
  const editor = podePublicar(usuario);
  const filtrado = Boolean(escolhida || busca);
  const destaque = !filtrado && resultado.pagina === 1 ? resultado.itens[0] : undefined;
  const cartoes = destaque ? resultado.itens.slice(1) : resultado.itens;

  const endereco = (mudanca: { categoria?: number | null; pagina?: number }) => {
    const p = new URLSearchParams();
    const categoria = mudanca.categoria === undefined ? escolhida?.id : mudanca.categoria;
    if (categoria) p.set("categoria", String(categoria));
    if (busca) p.set("q", busca);
    if (mudanca.pagina && mudanca.pagina > 1) p.set("pagina", String(mudanca.pagina));
    const texto = p.toString();
    return texto ? `/noticias?${texto}` : "/noticias";
  };

  return (
    <>
      <Titulo titulo="Notícias" texto="Comunicados, informes e novidades da DRE Pirituba/Jaraguá." icone="jornal" />
      <div className="faixa secao">
        {editor && (
          <p className="acoes-editor">
            <Link href="/admin/noticias/novo" className="botao"><Icone nome="mais" />Nova notícia</Link>
            <Link href="/admin/noticias" className="botao botao-claro">Gerenciar notícias</Link>
          </p>
        )}

        <div className="ferramentas">
          <form action="/noticias" className="busca" role="search">
            <label htmlFor="busca-noticias" className="oculto">Buscar notícias</label>
            {escolhida && <input type="hidden" name="categoria" value={escolhida.id} />}
            <div className="busca-campo">
              <Icone nome="lupa" />
              <input id="busca-noticias" name="q" type="search" key={busca} defaultValue={busca} placeholder="Buscar por palavra, assunto ou título" maxLength={100} />
              <button type="submit">Buscar</button>
            </div>
          </form>
          {categorias.length > 0 && (
            <nav className="filtros" aria-label="Filtrar por categoria">
              <Link href={endereco({ categoria: null })} aria-current={!escolhida ? "true" : undefined}>Todas</Link>
              {categorias.map((c) => (
                <Link key={c.id} href={endereco({ categoria: c.id })} aria-current={escolhida?.id === c.id ? "true" : undefined}>{c.nome}</Link>
              ))}
            </nav>
          )}
        </div>

        {filtrado && (
          <p className="resultado-info" role="status">
            <strong>{resultado.total}</strong> {resultado.total === 1 ? "notícia encontrada" : "notícias encontradas"}
            {busca && <> para “{busca}”</>}{escolhida && <> em {escolhida.nome}</>}.{" "}
            <Link href="/noticias">Limpar filtros</Link>
          </p>
        )}

        {resultado.itens.length === 0 ? (
          <div className="vazio">
            <Icone nome={filtrado ? "lupa" : "jornal"} />
            <strong>{filtrado ? "Nenhuma notícia encontrada" : "Nenhuma notícia publicada ainda"}</strong>
            {filtrado
              ? <p>Tente outras palavras ou <Link href="/noticias">veja todas as notícias</Link>.</p>
              : <p>Os comunicados da DRE aparecerão aqui assim que forem publicados.</p>}
          </div>
        ) : (
          <div className="pilha">
            {destaque && <DestaqueNoticia noticia={destaque} />}
            {cartoes.length > 0 && (
              <section aria-label={destaque ? "Mais notícias" : "Notícias"}>
                <div className="grade-noticias">{cartoes.map((n) => <CartaoNoticia key={n.id} noticia={n} />)}</div>
              </section>
            )}
          </div>
        )}

        <Paginacao pagina={resultado.pagina} paginas={resultado.paginas} endereco={(p) => endereco({ pagina: p })} />
      </div>
    </>
  );
}
