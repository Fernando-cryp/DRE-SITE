import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { CampoBusca } from "@/components/CampoBusca";
import { Icone, iconeDoAssunto } from "@/components/Icones";
import { dataDaNoticia, enderecoDaNoticia } from "@/components/Noticia";
import { Titulo } from "@/components/Titulo";
import { consulta } from "@/db";
import { buscarNoPortal, enderecoDoManual } from "@/modules/busca/servico";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Buscar no portal", robots: { index: false, follow: true } };

const LIMITE = 6;

/**
 * Busca única em assuntos, manuais, tutoriais, notícias e ramais, tolerante a erros de digitação
 * (src/lib/busca.ts). Cada grupo vem ordenado por relevância, e os grupos, pelo melhor resultado de cada um.
 */
export default async function Busca({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const busca = String((await searchParams).q ?? "").trim().slice(0, 100);
  const r = busca ? await buscarNoPortal(consulta, busca) : null;
  const q = encodeURIComponent(busca);
  // Os assuntos são atalhos: os tutoriais deles já aparecem nos resultados, então só contam se nada mais combinou.
  const total = r ? r.total || r.assuntos.length : 0;

  const grupos: { chave: string; pontos: number; conteudo: ReactNode }[] = r ? [
    {
      chave: "manuais", pontos: r.manuais[0]?.pontos ?? 0, conteudo: r.manuais.length > 0 && (
        <Grupo id="r-manuais" icone="janela" titulo="Manuais" quantidade={r.manuais.length}
          mais={r.manuais.length > LIMITE && <Link href={`/manuais?q=${q}`}>Ver todos os {r.manuais.length} manuais encontrados</Link>}>
          <ul className="lista">
            {r.manuais.slice(0, LIMITE).map((m) => (
              <li key={m.id}>
                <Link href={enderecoDoManual(m)} className="linha-resultado">
                  <strong>{m.nome}</strong>
                  <span className="data">{m.categoria || "Manual"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Grupo>
      ),
    },
    {
      chave: "tutoriais", pontos: r.tutoriais[0]?.pontos ?? 0, conteudo: r.tutoriais.length > 0 && (
        <Grupo id="r-tutoriais" icone="livro" titulo="Tutoriais" quantidade={r.tutoriais.length}
          mais={r.tutoriais.length > LIMITE && <Link href={`/tutoriais?q=${q}`}>Ver todos os {r.tutoriais.length} tutoriais encontrados</Link>}>
          <ul className="lista">
            {r.tutoriais.slice(0, LIMITE).map((t) => (
              <li key={t.id}>
                <Link href={`/tutoriais/${t.slug}`} className="linha-resultado">
                  <strong>{t.titulo}</strong>
                  <span className="data">{t.assunto}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Grupo>
      ),
    },
    {
      chave: "noticias", pontos: r.noticias[0]?.pontos ?? 0, conteudo: r.noticias.length > 0 && (
        <Grupo id="r-noticias" icone="jornal" titulo="Notícias" quantidade={r.noticias.length}
          mais={r.noticias.length > LIMITE && <Link href={`/noticias?q=${q}`}>Ver as notícias com “{busca}”</Link>}>
          <ul className="lista">
            {r.noticias.slice(0, LIMITE).map((n) => (
              <li key={n.id}>
                <Link href={enderecoDaNoticia(n)} className="linha-resultado">
                  <strong>{n.titulo}</strong>
                  <span className="data">{n.categoria} · {dataDaNoticia(n.data)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Grupo>
      ),
    },
    {
      chave: "ramais", pontos: r.ramais[0]?.pontos ?? 0, conteudo: r.ramais.length > 0 && (
        <Grupo id="r-ramais" icone="telefone" titulo="Ramais" quantidade={r.ramais.length}
          mais={r.ramais.length > LIMITE && <Link href={`/ramais?q=${q}`}>Ver todos os {r.ramais.length} setores encontrados</Link>}>
          <table className="tabela-ramais">
            <thead><tr><th scope="col">Setor</th><th scope="col">Ramal</th></tr></thead>
            <tbody>
              {r.ramais.slice(0, LIMITE).map((x) => <tr key={x.id}><th scope="row">{x.setor}</th><td>{x.numeros}</td></tr>)}
            </tbody>
          </table>
        </Grupo>
      ),
    },
  ].filter((g) => g.conteudo).sort((a, b) => b.pontos - a.pontos) : [];

  return (
    <>
      <Titulo titulo="Buscar no portal" texto="Pesquise ao mesmo tempo em manuais, tutoriais, notícias e ramais. Pequenos erros de digitação não atrapalham." />
      <div className="faixa secao">
        <form action="/busca" className="busca busca-grande busca-pagina" role="search">
          <label htmlFor="busca-pagina" className="oculto">Termo de busca</label>
          <div className="busca-campo">
            <Icone nome="lupa" />
            <CampoBusca key={busca} id="busca-pagina" valor={busca} placeholder="Manual, tutorial, setor ou ramal" autoFocus={!busca} />
            <button type="submit">Buscar</button>
          </div>
        </form>

        {r?.correcao && (
          <p className="correcao">
            Você quis dizer <Link href={`/busca?q=${encodeURIComponent(r.correcao)}`}><strong>{r.correcao}</strong></Link>?
          </p>
        )}

        {busca && (
          <p className="resultado-info" role="status">
            <strong>{total}</strong> {total === 1 ? "resultado" : "resultados"} para “{busca}”.
          </p>
        )}

        {busca && total === 0 && (
          <div className="vazio">
            <Icone nome="lupa" />
            <strong>Nada encontrado</strong>
            <p>Tente uma palavra mais curta ou o nome do sistema, como “SEI”, “EOL” ou “ticket”.</p>
          </div>
        )}

        <div className="resultados">
          {r && r.assuntos.length > 0 && (
            <Grupo id="r-assuntos" icone="ajuda" titulo="Assuntos" quantidade={r.assuntos.length}>
              <ul className="chips">
                {r.assuntos.map((a) => (
                  <li key={a.id}><Link href={`/tutoriais?assunto=${a.id}`} className="chip"><Icone nome={iconeDoAssunto(a.nome)} />{a.nome}</Link></li>
                ))}
              </ul>
            </Grupo>
          )}
          {grupos.map((g) => <Fragment key={g.chave}>{g.conteudo}</Fragment>)}
        </div>
      </div>
    </>
  );
}

function Grupo({ id, icone, titulo, quantidade, mais, children }: {
  id: string; icone: "janela" | "livro" | "jornal" | "telefone" | "ajuda"; titulo: string; quantidade: number; mais?: ReactNode; children: ReactNode;
}) {
  return (
    <section className="resultado-grupo" aria-labelledby={id}>
      <h2 id={id}><Icone nome={icone} />{titulo} <span className="selo">{quantidade}</span></h2>
      {children}
      {mais && <p className="ajuda">{mais}</p>}
    </section>
  );
}
