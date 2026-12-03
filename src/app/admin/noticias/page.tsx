import type { Metadata } from "next";
import Link from "next/link";
import { Categorias } from "@/components/FormulariosNoticia";
import { TituloGestao } from "@/components/Gestao";
import { Icone } from "@/components/Icones";
import { dataDaNoticia, enderecoDaNoticia } from "@/components/Noticia";
import { consulta } from "@/db";
import { exigirEditorNoticias } from "@/lib/sessao";
import { listar, listarCategorias, situacao, type Situacao } from "@/modules/noticias/servico";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Notícias" };

const selo: Record<Situacao, { classe: string; texto: string }> = {
  publicada: { classe: "selo selo-verde", texto: "Publicada" },
  agendada: { classe: "selo selo-azul", texto: "Agendada" },
  rascunho: { classe: "selo", texto: "Rascunho" },
};

export default async function GerenciarNoticias({ searchParams }: { searchParams: Promise<{ salvo?: string; excluida?: string; situacao?: string }> }) {
  await exigirEditorNoticias();
  const p = await searchParams;
  const [todas, categorias] = await Promise.all([listar(consulta, { rascunhos: true, limite: 500, semTexto: true }), listarCategorias(consulta)]);
  const filtro = (["publicada", "agendada", "rascunho"] as const).find((s) => s === p.situacao);
  const lista = filtro ? todas.filter((n) => situacao(n) === filtro) : todas;
  const contar = (s: Situacao) => todas.filter((n) => situacao(n) === s).length;

  return (
    <>
      <TituloGestao titulo="Notícias" texto="Publique, agende, edite e exclua comunicados. A notícia publicada mais recente aparece em destaque no início do portal.">
        <Link href="/admin/noticias/novo" className="botao"><Icone nome="mais" />Nova notícia</Link>
      </TituloGestao>

      {p.salvo && <p className="aviso aviso-ok" role="status">Notícia salva.</p>}
      {p.excluida && <p className="aviso aviso-ok" role="status">Notícia excluída.</p>}

      <div className="gestao-colunas">
        <section aria-label="Lista de notícias">
          <nav className="filtros" aria-label="Filtrar por situação" style={{ marginBottom: "1rem" }}>
            <Link href="/admin/noticias" aria-current={!filtro ? "true" : undefined}>Todas ({todas.length})</Link>
            <Link href="/admin/noticias?situacao=publicada" aria-current={filtro === "publicada" ? "true" : undefined}>Publicadas ({contar("publicada")})</Link>
            <Link href="/admin/noticias?situacao=agendada" aria-current={filtro === "agendada" ? "true" : undefined}>Agendadas ({contar("agendada")})</Link>
            <Link href="/admin/noticias?situacao=rascunho" aria-current={filtro === "rascunho" ? "true" : undefined}>Rascunhos ({contar("rascunho")})</Link>
          </nav>

          {lista.length === 0 ? (
            <div className="vazio">
              <Icone nome="jornal" />
              <strong>{filtro ? "Nenhuma notícia nesta situação" : "Nenhuma notícia cadastrada"}</strong>
              {!filtro && <p><Link href="/admin/noticias/novo">Escreva a primeira notícia</Link>.</p>}
            </div>
          ) : (
            <div className="tabela-envoltorio">
              <table className="tabela">
                <thead>
                  <tr><th scope="col">Título</th><th scope="col">Categoria</th><th scope="col">Publicação</th><th scope="col">Situação</th><th scope="col"><span className="oculto">Ações</span></th></tr>
                </thead>
                <tbody>
                  {lista.map((n) => {
                    const s = selo[situacao(n)];
                    return (
                      <tr key={n.id}>
                        <td><Link href={`/admin/noticias/${n.id}`}>{n.titulo}</Link></td>
                        <td>{n.categoria}</td>
                        <td className="numero" style={{ textAlign: "left" }}><time dateTime={n.data}>{dataDaNoticia(n.data)}</time></td>
                        <td><span className={s.classe}>{s.texto}</span></td>
                        <td className="numero">
                          <Link href={enderecoDaNoticia(n)} aria-label={`Ver “${n.titulo}” no portal`} title="Ver no portal"><Icone nome="olho" /></Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="painel">
          <h2>Categorias</h2>
          <p className="ajuda" style={{ marginTop: 0, marginBottom: ".75rem" }}>Só é possível excluir uma categoria sem notícias.</p>
          <Categorias categorias={categorias} />
        </section>
      </div>
    </>
  );
}
