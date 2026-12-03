import type { Metadata } from "next";
import Link from "next/link";
import { Icone, iconeDoAssunto } from "@/components/Icones";
import { dataDaNoticia, enderecoDaNoticia } from "@/components/Noticia";
import { Titulo } from "@/components/Titulo";
import { consulta } from "@/db";
import { combinaBusca } from "@/lib/texto";
import { pagina as paginaDeNoticias } from "@/modules/noticias/servico";
import { listar as listarRamais } from "@/modules/ramais/servico";
import { listar as listarTutoriais, listarAssuntos } from "@/modules/tutoriais/servico";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Buscar no portal", robots: { index: false, follow: true } };

const LIMITE = 6;

/** Busca única em assuntos de tutoriais, notícias publicadas, tutoriais publicados e ramais. */
export default async function Busca({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const busca = String((await searchParams).q ?? "").trim().slice(0, 100);
  const [noticias, tutoriais, ramais, todosAssuntos] = busca
    ? await Promise.all([
      paginaDeNoticias(consulta, { busca, porPagina: LIMITE }),
      listarTutoriais(consulta, { busca }),
      listarRamais(consulta, busca.slice(0, 80)),
      listarAssuntos(consulta, { comPublicados: true }),
    ])
    : [null, [], [], []];
  // Assuntos (com tutorial publicado) cujo nome combina com a busca: "impressora" leva a "Impressoras".
  const assuntos = todosAssuntos.filter((a) => combinaBusca(a.nome, busca));
  // Os assuntos são atalhos: os tutoriais deles já aparecem nos resultados, então só contam se nada mais combinou.
  const total = (noticias?.total ?? 0) + tutoriais.length + ramais.length || assuntos.length;
  const q = encodeURIComponent(busca);

  return (
    <>
      <Titulo titulo="Buscar no portal" texto="Pesquise ao mesmo tempo em assuntos, notícias, tutoriais e ramais." icone="lupa" />
      <div className="faixa secao">
        <form action="/busca" className="busca busca-grande busca-pagina" role="search">
          <label htmlFor="busca-pagina" className="oculto">Termo de busca</label>
          <div className="busca-campo">
            <Icone nome="lupa" />
            <input id="busca-pagina" name="q" type="search" key={busca} defaultValue={busca} placeholder="Notícia, tutorial, setor ou ramal" maxLength={100} autoFocus={!busca} />
            <button type="submit">Buscar</button>
          </div>
        </form>

        {busca && (
          <p className="resultado-info" role="status">
            <strong>{total}</strong> {total === 1 ? "resultado" : "resultados"} para “{busca}”.
          </p>
        )}

        {busca && total === 0 && (
          <div className="vazio">
            <Icone nome="lupa" />
            <strong>Nada encontrado</strong>
            <p>Confira a grafia ou tente uma palavra mais curta, como “ticket” ou “TIC”.</p>
          </div>
        )}

        <div className="resultados">
          {assuntos.length > 0 && (
            <section className="resultado-grupo" aria-labelledby="r-assuntos">
              <h2 id="r-assuntos"><Icone nome="ajuda" />Assuntos <span className="selo">{assuntos.length}</span></h2>
              <ul className="chips">
                {assuntos.map((a) => (
                  <li key={a.id}><Link href={`/tutoriais?assunto=${a.id}`} className="chip"><Icone nome={iconeDoAssunto(a.nome)} />{a.nome}</Link></li>
                ))}
              </ul>
            </section>
          )}

          {noticias && noticias.total > 0 && (
            <section className="resultado-grupo" aria-labelledby="r-noticias">
              <h2 id="r-noticias"><Icone nome="jornal" />Notícias <span className="selo">{noticias.total}</span></h2>
              <ul className="lista">
                {noticias.itens.map((n) => (
                  <li key={n.id}>
                    <Link href={enderecoDaNoticia(n)} className="linha-resultado">
                      <strong>{n.titulo}</strong>
                      <span className="data">{n.categoria} · {dataDaNoticia(n.data)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {noticias.total > LIMITE && <p className="ajuda"><Link href={`/noticias?q=${q}`}>Ver todas as {noticias.total} notícias encontradas</Link></p>}
            </section>
          )}

          {tutoriais.length > 0 && (
            <section className="resultado-grupo" aria-labelledby="r-tutoriais">
              <h2 id="r-tutoriais"><Icone nome="livro" />Tutoriais <span className="selo">{tutoriais.length}</span></h2>
              <ul className="lista">
                {tutoriais.slice(0, LIMITE).map((t) => (
                  <li key={t.id}>
                    <Link href={`/tutoriais/${t.slug}`} className="linha-resultado">
                      <strong>{t.titulo}</strong>
                      <span className="data">{t.assunto}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {tutoriais.length > LIMITE && <p className="ajuda"><Link href={`/tutoriais?q=${q}`}>Ver todos os {tutoriais.length} tutoriais encontrados</Link></p>}
            </section>
          )}

          {ramais.length > 0 && (
            <section className="resultado-grupo" aria-labelledby="r-ramais">
              <h2 id="r-ramais"><Icone nome="telefone" />Ramais <span className="selo">{ramais.length}</span></h2>
              <table className="tabela-ramais">
                <thead><tr><th scope="col">Setor</th><th scope="col">Ramal</th></tr></thead>
                <tbody>
                  {ramais.slice(0, LIMITE).map((r) => <tr key={r.id}><th scope="row">{r.setor}</th><td>{r.numeros}</td></tr>)}
                </tbody>
              </table>
              {ramais.length > LIMITE && <p className="ajuda"><Link href={`/ramais?q=${q}`}>Ver todos os {ramais.length} setores encontrados</Link></p>}
            </section>
          )}
        </div>
      </div>
    </>
  );
}
