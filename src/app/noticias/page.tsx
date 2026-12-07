import type { Metadata } from "next";
import Link from "next/link";
import { AcoesEditor } from "@/components/AcoesEditor";
import { Icone } from "@/components/Icones";
import { DestaqueNoticia, LinhaNoticia } from "@/components/Noticia";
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
  const demais = destaque ? resultado.itens.slice(1) : resultado.itens;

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
      <Titulo titulo="Notícias" texto="Comunicados, informes e novidades da DRE Pirituba/Jaraguá." />
      <div className="faixa secao colunas">
        <aside className="navegacao-lateral">
          <form action="/noticias" className="busca" role="search">
            <label htmlFor="busca-noticias" className="oculto">Buscar notícias</label>
            {escolhida && <input type="hidden" name="categoria" value={escolhida.id} />}
            <div className="busca-campo">
              <input id="busca-noticias" name="q" type="search" key={busca} defaultValue={busca} placeholder="Buscar notícias" maxLength={100} />
              <button type="submit"><Icone nome="lupa" /><span className="oculto">Buscar</span></button>
            </div>
          </form>
          {categorias.length > 0 && (
            <nav aria-labelledby="titulo-categorias">
              <h2 id="titulo-categorias">Categorias</h2>
              <Link href={endereco({ categoria: null })} aria-current={!escolhida ? "true" : undefined}>Todas</Link>
              {categorias.map((c) => (
                <Link key={c.id} href={endereco({ categoria: c.id })} aria-current={escolhida?.id === c.id ? "true" : undefined}>{c.nome}</Link>
              ))}
            </nav>
          )}
        </aside>

        <div>
          {editor && (
            <AcoesEditor novo={{ href: "/admin/noticias/novo", rotulo: "Nova notícia" }} gerenciar={{ href: "/admin/noticias", rotulo: "Gerenciar notícias" }} />
          )}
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
            <ul className="noticias">
              {destaque && <li><DestaqueNoticia noticia={destaque} /></li>}
              {demais.map((n) => <li key={n.id}><LinhaNoticia noticia={n} nivel="h2" /></li>)}
            </ul>
          )}

          <Paginacao pagina={resultado.pagina} paginas={resultado.paginas} endereco={(p) => endereco({ pagina: p })} />
        </div>
      </div>
    </>
  );
}
