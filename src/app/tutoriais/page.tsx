import type { Metadata } from "next";
import Link from "next/link";
import { AcoesEditor } from "@/components/AcoesEditor";
import { Icone } from "@/components/Icones";
import { Titulo } from "@/components/Titulo";
import { consulta } from "@/db";
import { combinaBusca } from "@/lib/texto";
import { usuarioAtual } from "@/lib/sessao";
import { listar, listarAssuntos, podeEditar } from "@/modules/tutoriais/servico";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ q?: string; assunto?: string }> }): Promise<Metadata> {
  const { q, assunto } = await searchParams;
  return {
    title: "Tutoriais",
    description: "Tutoriais de TIC da DRE Pirituba/Jaraguá: passo a passo, vídeos e manuais em PDF, organizados por assunto.",
    alternates: { canonical: "/tutoriais" },
    // Buscas e filtros por assunto não são indexados como páginas próprias.
    robots: q || assunto ? { index: false, follow: true } : undefined,
  };
}

export default async function Tutoriais({ searchParams }: { searchParams: Promise<{ q?: string; assunto?: string }> }) {
  const parametros = await searchParams;
  const busca = String(parametros.q ?? "").trim().slice(0, 100);
  const assuntos = await listarAssuntos(consulta);
  const assunto = assuntos.find((a) => String(a.id) === parametros.assunto);
  const lista = await listar(consulta, { busca, assuntoId: assunto?.id });
  const editor = podeEditar(await usuarioAtual());
  // Sem resultado dentro de um assunto, sugere outros assuntos (com tutorial publicado) cujo nome combina com a busca.
  // Sem assunto escolhido isso quase nunca ocorre: a busca de tutoriais já procura no nome do assunto.
  const comPublicados = busca && lista.length === 0 ? await listarAssuntos(consulta, { comPublicados: true }) : [];
  const sugeridos = comPublicados.filter((a) => a.id !== assunto?.id && combinaBusca(a.nome, busca));

  return (
    <>
      <Titulo titulo="Tutoriais" texto="Escolha um assunto ou pesquise pelo problema." />
      <div className="faixa secao colunas">
        <aside className="navegacao-lateral">
          <form action="/tutoriais" className="busca" role="search">
            <label htmlFor="q" className="oculto">Buscar tutorial</label>
            <div className="busca-campo">
              <input id="q" name="q" type="search" key={busca} defaultValue={busca} placeholder="Buscar tutorial" maxLength={100} />
              <button type="submit"><Icone nome="lupa" /><span className="oculto">Buscar</span></button>
            </div>
          </form>
          <nav aria-labelledby="titulo-assuntos">
            <h2 id="titulo-assuntos">Assuntos</h2>
            <Link href="/tutoriais" aria-current={!assunto ? "true" : undefined}>Todos os assuntos</Link>
            {assuntos.map((a) => (
              <Link key={a.id} href={`/tutoriais?assunto=${a.id}`} aria-current={assunto?.id === a.id ? "true" : undefined}>{a.nome}</Link>
            ))}
          </nav>
        </aside>
        <div>
          {editor && <AcoesEditor novo={{ href: "/admin/tutoriais/novo", rotulo: "Novo tutorial" }} gerenciar={{ href: "/admin/tutoriais", rotulo: "Gerenciar tutoriais" }} />}
          {assuntos.filter((a) => lista.some((t) => t.assuntoId === a.id)).map((a) => (
            <section key={a.id} className="grupo">
              <h2>{a.nome}</h2>
              <ul className="linhas">
                {lista.filter((t) => t.assuntoId === a.id).map((t) => (
                  <li key={t.id}>
                    <Link href={`/tutoriais/${t.slug}`} className="linha-tutorial">
                      <span className="linha-titulo">{t.titulo}</span>
                      <span className="selos">
                        {t.videoId && <span className="selo"><Icone nome="video" />Vídeo</span>}
                        {t.pdfArquivo && <span className="selo"><Icone nome="pdf" />PDF</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {!lista.length && (
            busca || assunto
              ? (
                <div className="vazio">
                  <Icone nome="lupa" />
                  <p>Nada encontrado. Tente outra palavra ou <Link href="/tutoriais">veja todos os tutoriais</Link>.</p>
                  {sugeridos.length > 0 && (
                    <>
                      <p>Assuntos relacionados:</p>
                      <ul className="chips">
                        {sugeridos.map((a) => <li key={a.id}><Link href={`/tutoriais?assunto=${a.id}`} className="chip">{a.nome}</Link></li>)}
                      </ul>
                    </>
                  )}
                </div>
              )
              : <div className="vazio"><Icone nome="livro" /><p>Nenhum tutorial publicado ainda.</p></div>
          )}
        </div>
      </div>
    </>
  );
}
