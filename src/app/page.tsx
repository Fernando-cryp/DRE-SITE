import type { Metadata } from "next";
import Link from "next/link";
import { CampoBusca } from "@/components/CampoBusca";
import { Icone, iconeDoAssunto } from "@/components/Icones";
import { HojeNaDre, situacaoDoAuditorio } from "@/components/HojeNaDre";
import { DestaqueNoticia, LinhaNoticia } from "@/components/Noticia";
import { consulta } from "@/db";
import { config } from "@/lib/config";
import { jsonLd } from "@/lib/dados-estruturados";
import { instituicao } from "@/lib/instituicao";
import { usuarioAtual } from "@/lib/sessao";
import { hoje } from "@/modules/auditorio/calendario";
import { reservasDoMes } from "@/modules/auditorio/servico";
import { pagina as paginaDeNoticias, podePublicar } from "@/modules/noticias/servico";
import { assuntosComContagem, contagem as contagemDeTutoriais } from "@/modules/tutoriais/servico";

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
    seguro("assuntos", assuntosComContagem(consulta)),
    seguro("tutoriais", contagemDeTutoriais(consulta)),
    seguro("reservas", reservasDoMes(consulta, dia.slice(0, 7))),
    usuarioAtual(),
  ]);
  const [principal, ...ultimas] = noticias?.itens ?? [];
  const reservasHoje = reservas?.filter((r) => r.data === dia).length;
  const avisoDeEditor = !principal && podePublicar(usuario) && noticias;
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
      <section className="abertura" aria-labelledby="titulo-portal">
        <div className="faixa abertura-linha">
          <div>
            <h1 id="titulo-portal">Portal da {instituicao.sigla}</h1>
            <p className="abertura-texto">Notícias, tutoriais de TIC, manuais, ramais e reserva do auditório em um só lugar.</p>
          </div>
          {/* Traço branco da placa de identificação (Manual de Identidade Visual, p. 37). */}
          <span className="placa-traco" aria-hidden="true" />
          {/* Os assuntos ficam só em "Tutoriais por assunto", mais abaixo, para não aparecerem duas vezes. */}
          <form action="/busca" className="busca busca-grande" role="search" aria-label="Buscar no portal">
            <label htmlFor="busca-geral">O que você procura?</label>
            <div className="busca-campo">
              <CampoBusca id="busca-geral" placeholder="Manual, tutorial ou ramal" />
              <button type="submit"><Icone nome="lupa" />Buscar</button>
            </div>
          </form>
        </div>
        <HojeNaDre dia={dia} reservasHoje={reservasHoje} ultima={principal} telefone={instituicao.telefone} />
      </section>

      <div className={principal || avisoDeEditor ? "faixa secao colunas-inicio" : "faixa secao"}>
        {principal ? (
          <section aria-labelledby="titulo-noticias">
            <div className="secao-cabeca">
              <h2 id="titulo-noticias">Notícias</h2>
              <Link href="/noticias">Todas as notícias</Link>
            </div>
            <ul className="noticias">
              <li><DestaqueNoticia noticia={principal} nivel="h3" /></li>
              {ultimas.map((n) => <li key={n.id}><LinhaNoticia noticia={n} /></li>)}
            </ul>
          </section>
        ) : (
          avisoDeEditor && (
            <p className="aviso aviso-info">
              Nenhuma notícia publicada ainda. A notícia mais recente aparecerá em destaque aqui.{" "}
              <Link href="/admin/noticias/novo">Publicar a primeira notícia</Link>.
            </p>
          )
        )}

        <section aria-labelledby="titulo-servicos">
          <div className="secao-cabeca">
            <h2 id="titulo-servicos">Serviços</h2>
          </div>
          <ul className="servicos">
            <li>
              <Link href="/tutoriais" className="servico">
                <span className="servico-icone"><Icone nome="livro" /></span>
                <h3>Tutoriais</h3>
                <p>
                  Passo a passo, vídeos e manuais em PDF para resolver problemas de TIC.
                  {tutoriais && tutoriais.publicados > 0 && (
                    <> <span className="servico-dado">{tutoriais.publicados} {tutoriais.publicados === 1 ? "tutorial publicado" : "tutoriais publicados"}.</span></>
                  )}
                </p>
              </Link>
            </li>
            <li>
              <Link href="/manuais" className="servico">
                <span className="servico-icone"><Icone nome="janela" /></span>
                <h3>Manuais</h3>
                <p>Acesso às ferramentas da DRE, como EOL e SED, com PDF explicativo.</p>
              </Link>
            </li>
            <li>
              <Link href="/ramais" className="servico">
                <span className="servico-icone"><Icone nome="telefone" /></span>
                <h3>Ramais</h3>
                <p>Telefone e ramal de cada setor, com busca por nome ou número.</p>
              </Link>
            </li>
            <li>
              <Link href="/auditorio" className="servico">
                <span className="servico-icone"><Icone nome="calendario" /></span>
                <h3>Auditório</h3>
                <p>
                  Agenda da sala e pedido de reserva.
                  {reservasHoje !== undefined && (
                    <> <span className="servico-dado">Hoje: {situacaoDoAuditorio(reservasHoje, dia).replace(/^./, (l) => l.toLowerCase())}.</span></>
                  )}
                </p>
              </Link>
            </li>
            <li>
              <Link href="/suporte" className="servico">
                <span className="servico-icone"><Icone nome="ajuda" /></span>
                <h3>Suporte de TIC</h3>
                <p>Como pedir ajuda à equipe de TIC e o que informar no pedido.</p>
              </Link>
            </li>
            {/* Sem notícias publicadas, a seção de notícias não aparece; o serviço leva à página delas. */}
            {!principal && (
              <li>
                <Link href="/noticias" className="servico">
                  <span className="servico-icone"><Icone nome="jornal" /></span>
                  <h3>Notícias</h3>
                  <p>Comunicados e avisos da DRE.</p>
                </Link>
              </li>
            )}
          </ul>
        </section>
      </div>

      {assuntos && assuntos.length > 0 && (
        <section className="faixa secao" aria-labelledby="titulo-assuntos">
          <div className="secao-cabeca">
            <h2 id="titulo-assuntos">Tutoriais por assunto</h2>
            <Link href="/tutoriais">Todos os tutoriais</Link>
          </div>
          <ul className="assuntos-grade">
            {assuntos.map((a) => (
              <li key={a.id}>
                <Link href={`/tutoriais?assunto=${a.id}`} className="assunto-cartao">
                  <span className="assunto-icone"><Icone nome={iconeDoAssunto(a.nome)} /></span>
                  <span className="assunto-nome">{a.nome}</span>
                  <span className="assunto-qtd">{a.tutoriais === 0 ? "Nenhum tutorial ainda" : `${a.tutoriais} ${a.tutoriais === 1 ? "tutorial" : "tutoriais"}`}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
