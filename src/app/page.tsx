import type { Metadata } from "next";
import Link from "next/link";
import { Icone, iconeDoAssunto } from "@/components/Icones";
import { DestaqueNoticia, ItemNoticia } from "@/components/Noticia";
import { consulta } from "@/db";
import { config } from "@/lib/config";
import { jsonLd } from "@/lib/dados-estruturados";
import { instituicao } from "@/lib/instituicao";
import { usuarioAtual } from "@/lib/sessao";
import { hoje } from "@/modules/auditorio/calendario";
import { reservasDoMes } from "@/modules/auditorio/servico";
import { pagina as paginaDeNoticias, podePublicar } from "@/modules/noticias/servico";
import { contagem as contagemDeTutoriais, listarAssuntos } from "@/modules/tutoriais/servico";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { absolute: `Portal ${instituicao.sigla}` }, alternates: { canonical: "/" } };

/** Cada bloco carrega de forma independente: se o banco falhar, a página abre com o que for possível. */
async function seguro<T>(rotulo: string, promessa: Promise<T>): Promise<T | null> {
  try {
    return await promessa;
  } catch (erro) {
    console.error(`Início: falha ao carregar ${rotulo}:`, erro);
    return null;
  }
}

export default async function Inicio() {
  const dia = hoje();
  const [noticias, assuntos, tutoriais, reservas, usuario] = await Promise.all([
    seguro("notícias", paginaDeNoticias(consulta, { porPagina: 5 })),
    seguro("assuntos", listarAssuntos(consulta)),
    seguro("tutoriais", contagemDeTutoriais(consulta)),
    seguro("reservas", reservasDoMes(consulta, dia.slice(0, 7))),
    usuarioAtual(),
  ]);
  const [principal, ...ultimas] = noticias?.itens ?? [];
  const reservasHoje = reservas?.filter((r) => r.data === dia).length;
  // Somente dados oficiais já cadastrados em src/lib/instituicao.ts; campos vazios ficam de fora.
  const orgao = {
    "@type": "GovernmentOrganization",
    name: instituicao.nome,
    alternateName: instituicao.sigla,
    url: `${config().url}/`,
    ...(instituicao.telefoneInternacional && { telephone: instituicao.telefoneInternacional }),
    ...(instituicao.email && { email: instituicao.email }),
    ...(instituicao.endereco && { address: instituicao.endereco }),
    parentOrganization: { "@type": "GovernmentOrganization", name: instituicao.vinculo },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(orgao) }} />
      <section className="abertura">
        <div className="faixa abertura-linha">
          <div>
            <p className="sobretitulo">Diretoria Regional de Educação</p>
            <h1>Portal da {instituicao.sigla}</h1>
            <p className="abertura-texto">Notícias da DRE, tutoriais de TIC, ramais dos setores e reserva do auditório em um só lugar.</p>
          </div>
          <form action="/busca" className="busca busca-grande" role="search" aria-label="Buscar no portal">
            <label htmlFor="busca-geral">O que você procura?</label>
            <div className="busca-campo">
              <Icone nome="lupa" />
              <input id="busca-geral" name="q" type="search" placeholder="Notícia, tutorial, setor ou ramal" maxLength={100} />
              <button type="submit">Buscar</button>
            </div>
            {assuntos && assuntos.length > 0 && (
              <ul className="chips" aria-label="Assuntos frequentes">
                {assuntos.slice(0, 4).map((a) => (
                  <li key={a.id}><Link href={`/tutoriais?assunto=${a.id}`} className="chip">{a.nome}</Link></li>
                ))}
              </ul>
            )}
          </form>
        </div>
      </section>

      {principal ? (
        <section className="faixa secao" aria-labelledby="titulo-noticias">
          <div className="secao-cabeca">
            <h2 id="titulo-noticias">Notícias</h2>
            <Link href="/noticias" className="link-seta">Todas as notícias<Icone nome="seta" /></Link>
          </div>
          <div className="destaques">
            <DestaqueNoticia noticia={principal} nivel="h3" />
            {ultimas.length > 0 && (
              <div className="ultimas">
                <h3 className="ultimas-titulo">Últimas publicações</h3>
                {ultimas.map((n) => <ItemNoticia key={n.id} noticia={n} />)}
              </div>
            )}
          </div>
        </section>
      ) : (
        podePublicar(usuario) && noticias && (
          <div className="faixa secao">
            <p className="aviso aviso-info">
              Nenhuma notícia publicada ainda. A notícia mais recente aparecerá em destaque aqui.{" "}
              <Link href="/admin/noticias/novo">Publicar a primeira notícia</Link>.
            </p>
          </div>
        )
      )}

      <section className="secao secao-superficie" aria-labelledby="titulo-servicos">
        <div className="faixa">
          <div className="secao-cabeca">
            <div>
              <h2 id="titulo-servicos">Serviços</h2>
              <p>Acesso rápido ao que você mais usa no dia a dia.</p>
            </div>
          </div>
          <ul className="servicos">
            <li className="servico">
              <span className="servico-icone"><Icone nome="livro" /></span>
              <h3>Tutoriais</h3>
              <p>Passo a passo, vídeos e manuais em PDF para resolver problemas de TIC.</p>
              {tutoriais && tutoriais.publicados > 0 && (
                <p className="servico-extra selo selo-azul">{tutoriais.publicados} {tutoriais.publicados === 1 ? "tutorial publicado" : "tutoriais publicados"}</p>
              )}
              <Link href="/tutoriais" className="link-seta">Ver tutoriais<Icone nome="seta" /></Link>
            </li>
            <li className="servico">
              <span className="servico-icone"><Icone nome="telefone" /></span>
              <h3>Ramais</h3>
              <p>Telefone geral <span className="servico-tel">{instituicao.telefone}</span></p>
              <form action="/ramais" role="search" className="servico-extra" aria-label="Buscar ramal">
                <label htmlFor="busca-ramal" className="oculto">Buscar setor ou ramal</label>
                <div className="busca-campo">
                  <input id="busca-ramal" name="q" type="search" placeholder="Setor ou número" maxLength={80} />
                  <button type="submit">Buscar</button>
                </div>
              </form>
              <Link href="/ramais" className="link-seta">Todos os ramais<Icone nome="seta" /></Link>
            </li>
            <li className="servico">
              <span className="servico-icone"><Icone nome="calendario" /></span>
              <h3>Auditório</h3>
              <p>Consulte a agenda da sala e peça uma reserva.</p>
              {reservasHoje !== undefined && (
                <p className={`servico-extra selo ${reservasHoje ? "selo-amarelo" : "selo-verde"}`}>
                  {reservasHoje
                    ? `Hoje: ${reservasHoje} ${reservasHoje === 1 ? "reserva confirmada" : "reservas confirmadas"}`
                    : "Nenhuma reserva confirmada para hoje"}
                </p>
              )}
              <Link href="/auditorio" className="link-seta">Ver agenda<Icone nome="seta" /></Link>
            </li>
            <li className="servico">
              <span className="servico-icone"><Icone nome="ajuda" /></span>
              <h3>Suporte</h3>
              <p>Como pedir ajuda à equipe de TIC e o que informar no pedido.</p>
              <Link href="/suporte" className="link-seta">Abrir suporte<Icone nome="seta" /></Link>
            </li>
          </ul>
        </div>
      </section>

      {assuntos && assuntos.length > 0 && (
        <section className="faixa secao" aria-labelledby="titulo-assuntos">
          <div className="secao-cabeca">
            <h2 id="titulo-assuntos">Tutoriais por assunto</h2>
            <Link href="/tutoriais" className="link-seta">Todos os tutoriais<Icone nome="seta" /></Link>
          </div>
          <ul className="chips">
            {assuntos.map((a) => (
              <li key={a.id}><Link href={`/tutoriais?assunto=${a.id}`} className="chip"><Icone nome={iconeDoAssunto(a.nome)} />{a.nome}</Link></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
