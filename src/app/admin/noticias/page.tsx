import type { Metadata } from "next";
import Link from "next/link";
import { Categorias, TrocarCategoria } from "@/components/FormulariosNoticia";
import { TituloGestao } from "@/components/Gestao";
import { Icone } from "@/components/Icones";
import { dataDaNoticia, enderecoDaNoticia } from "@/components/Noticia";
import { consulta } from "@/db";
import { exigirEditorNoticias } from "@/lib/sessao";
import { combinaBusca } from "@/lib/texto";
import { listar, listarCategorias, situacao, type Situacao } from "@/modules/noticias/servico";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Notícias" };

const selo: Record<Situacao, { classe: string; texto: string }> = {
  publicada: { classe: "selo selo-verde", texto: "Publicada" },
  agendada: { classe: "selo selo-azul", texto: "Agendada" },
  rascunho: { classe: "selo", texto: "Rascunho" },
};

const SITUACOES = [
  { valor: undefined, rotulo: "Todas" },
  { valor: "publicada", rotulo: "Publicadas" },
  { valor: "agendada", rotulo: "Agendadas" },
  { valor: "rascunho", rotulo: "Rascunhos" },
] as const;

type Busca = { salvo?: string; excluida?: string; situacao?: string; categoria?: string; q?: string };

/** Endereço da lista mantendo os outros filtros. */
const endereco = (p: { situacao?: string; categoria?: number; q?: string }) => {
  const s = new URLSearchParams();
  if (p.situacao) s.set("situacao", p.situacao);
  if (p.categoria) s.set("categoria", String(p.categoria));
  if (p.q) s.set("q", p.q);
  const texto = s.toString();
  return `/admin/noticias${texto ? `?${texto}` : ""}`;
};

export default async function GerenciarNoticias({ searchParams }: { searchParams: Promise<Busca> }) {
  await exigirEditorNoticias();
  const p = await searchParams;
  const [todas, categorias] = await Promise.all([listar(consulta, { rascunhos: true, limite: 500, semTexto: true }), listarCategorias(consulta)]);
  const filtro = (["publicada", "agendada", "rascunho"] as const).find((s) => s === p.situacao);
  const categoria = categorias.find((c) => String(c.id) === p.categoria);
  const busca = String(p.q ?? "").trim().slice(0, 100);

  // Categoria e busca valem para tudo; a situação filtra por último, para as contagens das abas mostrarem quantas há em cada uma.
  const base = todas.filter((n) => (!categoria || n.categoriaId === categoria.id) && (!busca || combinaBusca(n.titulo, busca)));
  const lista = filtro ? base.filter((n) => situacao(n) === filtro) : base;
  const contar = (s?: Situacao) => (s ? base.filter((n) => situacao(n) === s).length : base.length);
  const porCategoria: Record<number, number> = {};
  for (const n of todas) porCategoria[n.categoriaId] = (porCategoria[n.categoriaId] ?? 0) + 1;
  const comFiltro = Boolean(filtro || categoria || busca);

  return (
    <>
      <TituloGestao titulo="Notícias" texto="Publique, agende, edite e exclua comunicados. A notícia publicada mais recente aparece em destaque no início do portal.">
        <Link href="/admin/noticias/novo" className="botao"><Icone nome="mais" />Nova notícia</Link>
      </TituloGestao>

      {p.salvo && <p className="aviso aviso-ok" role="status">Notícia salva.</p>}
      {p.excluida && <p className="aviso aviso-ok" role="status">Notícia excluída.</p>}

      <div className="gestao-colunas">
        <section aria-label="Lista de notícias" className="noticias-gestao-area">
          <div className="noticias-ferramentas">
            <form action="/admin/noticias" className="busca" role="search">
              {filtro && <input type="hidden" name="situacao" value={filtro} />}
              {categoria && <input type="hidden" name="categoria" value={categoria.id} />}
              <label htmlFor="q" className="oculto">Buscar notícia pelo título</label>
              <div className="busca-campo">
                <input id="q" name="q" type="search" defaultValue={busca} placeholder="Buscar pelo título" />
                <button type="submit"><Icone nome="lupa" /><span className="oculto">Buscar</span></button>
              </div>
            </form>
            <nav className="filtros" aria-label="Filtrar por situação">
              {SITUACOES.map((s) => (
                <Link key={s.rotulo} href={endereco({ situacao: s.valor, categoria: categoria?.id, q: busca })} aria-current={filtro === s.valor ? "true" : undefined}>
                  {s.rotulo} ({contar(s.valor)})
                </Link>
              ))}
            </nav>
          </div>

          {comFiltro && (
            <p className="resultado-info">
              {lista.length === 1 ? "1 notícia" : `${lista.length} notícias`}
              {categoria && <> em <strong>{categoria.nome}</strong></>}
              {busca && <> com “<strong>{busca}</strong>”</>}
              {" · "}<Link href="/admin/noticias">Limpar filtros</Link>
            </p>
          )}

          {lista.length === 0 ? (
            <div className="vazio">
              <Icone nome="jornal" />
              <strong>{comFiltro ? "Nenhuma notícia com esses filtros" : "Nenhuma notícia cadastrada"}</strong>
              {comFiltro ? <p><Link href="/admin/noticias">Ver todas as notícias</Link>.</p> : <p><Link href="/admin/noticias/novo">Escreva a primeira notícia</Link>.</p>}
            </div>
          ) : (
            <ul className="noticias-gestao">
              {lista.map((n) => {
                const s = selo[situacao(n)];
                return (
                  <li key={n.id} className="noticia-gestao">
                    <div className="noticia-gestao-capa" aria-hidden="true">
                      {/* Prévia direta, sem next/image: a capa de um rascunho só é liberada para quem está logado. */}
                      {n.capa ? <img src={`/noticias/${n.slug}/capa?v=${n.capa.slice(0, 8)}`} alt="" loading="lazy" /> : <Icone nome="jornal" />}
                    </div>
                    <div className="noticia-gestao-corpo">
                      <Link href={`/admin/noticias/${n.id}`} className="noticia-gestao-titulo">{n.titulo}</Link>
                      <p className="noticia-gestao-meta">
                        <span className={s.classe}>{s.texto}</span>
                        <time dateTime={n.data}>{dataDaNoticia(n.data)}</time>
                      </p>
                      <div className="noticia-gestao-rodape">
                        <TrocarCategoria id={n.id} titulo={n.titulo} categoriaId={n.categoriaId} categorias={categorias} />
                        <div className="noticia-gestao-acoes">
                          <Link href={`/admin/noticias/${n.id}`} className="botao botao-claro botao-pequeno"><Icone nome="editar" />Editar</Link>
                          <Link href={enderecoDaNoticia(n)} className="botao botao-claro botao-pequeno" aria-label={`Ver “${n.titulo}” no portal`}><Icone nome="olho" />Ver</Link>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="painel">
          <h2>Categorias</h2>
          <p className="ajuda" style={{ marginTop: 0, marginBottom: ".75rem" }}>Clique numa categoria para ver só as notícias dela. Só dá para excluir uma categoria vazia.</p>
          <Categorias categorias={categorias} contagem={porCategoria} ativa={categoria?.id} />
        </section>
      </div>
    </>
  );
}
