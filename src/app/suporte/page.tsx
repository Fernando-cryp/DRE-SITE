import type { Metadata } from "next";
import Link from "next/link";
import { Icone, iconeDoAssunto } from "@/components/Icones";
import { Titulo } from "@/components/Titulo";
import { consulta } from "@/db";
import { instituicao } from "@/lib/instituicao";
import { listarAssuntos } from "@/modules/tutoriais/servico";

export const dynamic = "force-dynamic";

/** Central de chamados da Secretaria Municipal de Educação. */
const SUPORTE_SME = "https://suporte.sme.prefeitura.sp.gov.br/support/home";
export const metadata: Metadata = {
  title: "Suporte",
  description: "Como pedir ajuda à equipe de TIC da DRE Pirituba/Jaraguá.",
  alternates: { canonical: "/suporte" },
};

export default async function Suporte() {
  const assuntos = await listarAssuntos(consulta);
  const { suporte } = instituicao;
  const temCanais = Boolean(suporte.email || suporte.chamados || suporte.horario);
  return (
    <>
      <Titulo
        titulo="Central de suporte"
        texto="Comece pelo assunto do problema. Muitos casos já têm um tutorial com a solução."
        acao={<>
          <p><strong>Sabe o nome do problema?</strong> Procure direto nos tutoriais.</p>
          <Link href="/tutoriais" className="botao"><Icone nome="lupa" />Pesquisar tutoriais</Link>
        </>}
      />
      <div className="faixa secao">
        <h2 className="oculto">Assuntos</h2>
        <ul className="temas">
          {assuntos.map((a) => (
            <li key={a.id}><Link href={`/tutoriais?assunto=${a.id}`} className="tema"><Icone nome={iconeDoAssunto(a.nome)} />{a.nome}</Link></li>
          ))}
        </ul>

        <div className="colunas colunas-iguais">
          <section className="painel">
            <h2>Antes de pedir ajuda, anote</h2>
            <ol className="passos">
              <li>O que você tentava fazer.</li>
              <li>A mensagem de erro que apareceu (uma foto da tela ajuda).</li>
              <li>O seu setor e o equipamento usado.</li>
            </ol>
            <p className="aviso">Nunca envie a sua senha, nem para a equipe de suporte.</p>
            <h2>Assinatura de e-mail</h2>
            <p>Gere a sua assinatura no modelo oficial da DRE e cole no Outlook. É preciso entrar no portal.</p>
            <p><Link href="/assinatura" className="botao botao-claro"><Icone nome="usuario" />Gerar minha assinatura</Link></p>
          </section>
          <section className="painel painel-destaque">
            <h2>Falar com a TIC</h2>
            {temCanais ? (
              <dl className="contatos">
                {suporte.chamados && <div><dt>Abrir chamado</dt><dd><a href={suporte.chamados} target="_blank" rel="noopener noreferrer">{suporte.chamados}</a></dd></div>}
                {suporte.email && <div><dt>E-mail</dt><dd><a href={`mailto:${suporte.email}`}>{suporte.email}</a></dd></div>}
                {suporte.horario && <div><dt>Horário</dt><dd>{suporte.horario}</dd></div>}
              </dl>
            ) : (
              <p>Ligue para a equipe de TIC pelo ramal do setor.</p>
            )}
            <p>Para problemas em sistemas da SME, você também pode abrir um chamado direto no Suporte.SME.</p>
            <p className="acoes-editor contato-acoes">
              <a href={SUPORTE_SME} target="_blank" rel="noopener noreferrer" className="botao">
                Abrir chamado no Suporte.SME<Icone nome="externo" /><span className="oculto"> (abre em nova aba)</span>
              </a>
              <Link href="/ramais?q=TIC" className="botao botao-claro"><Icone nome="telefone" />Ramais da TIC</Link>
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
