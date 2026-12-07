import type { Metadata } from "next";
import Link from "next/link";
import { TituloGestao } from "@/components/Gestao";
import { Icone, type NomeIcone } from "@/components/Icones";
import { consulta } from "@/db";
import { exigirGestao } from "@/lib/sessao";
import { confirmadasFuturas, pedidosPendentes } from "@/modules/auditorio/servico";
import { contagem as contagemNoticias } from "@/modules/noticias/servico";
import { listar as listarManuais } from "@/modules/manuais/servico";
import { listar as listarRamais } from "@/modules/ramais/servico";
import { contagem as contagemDeTutoriais } from "@/modules/tutoriais/servico";
import { cadastrosPendentes, gereAuditorio, listarContas } from "@/modules/usuarios/servico";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Visão geral" };

type Numero = { rotulo: string; valor: number; tom?: "alerta" | "ok" };
type Area = { titulo: string; icone: NomeIcone; href: string; numeros: Numero[]; acao?: { href: string; rotulo: string } };

export default async function Painel() {
  const u = await exigirGestao();
  const noticias = u.administrador || u.editorNoticias;
  const tic = u.administrador || u.editorTic;
  const auditorio = gereAuditorio(u);
  const [n, tutoriais, ramais, manuais, pedidos, confirmadas, cadastros, contas] = await Promise.all([
    noticias ? contagemNoticias(consulta) : null,
    tic ? contagemDeTutoriais(consulta) : null,
    tic ? listarRamais(consulta) : null,
    // Antes de aplicar a migração 0010 a tabela não existe: o painel abre mesmo assim.
    tic ? listarManuais(consulta).catch(() => null) : null,
    auditorio ? pedidosPendentes(consulta) : null,
    auditorio ? confirmadasFuturas(consulta) : null,
    u.administrador ? cadastrosPendentes(consulta) : null,
    u.administrador ? listarContas(consulta) : null,
  ]);

  const areas: Area[] = [];
  if (n) areas.push({
    titulo: "Notícias", icone: "jornal", href: "/admin/noticias", acao: { href: "/admin/noticias/novo", rotulo: "Nova notícia" },
    numeros: [{ rotulo: "publicadas", valor: n.publicadas, tom: "ok" }, { rotulo: "agendadas", valor: n.agendadas }, { rotulo: "rascunhos", valor: n.rascunhos }],
  });
  if (tutoriais) areas.push({
    titulo: "Tutoriais", icone: "livro", href: "/admin/tutoriais", acao: { href: "/admin/tutoriais/novo", rotulo: "Novo tutorial" },
    numeros: [{ rotulo: "publicados", valor: tutoriais.publicados, tom: "ok" }, { rotulo: "rascunhos", valor: tutoriais.rascunhos }],
  });
  if (ramais) areas.push({ titulo: "Ramais", icone: "telefone", href: "/admin/ramais", numeros: [{ rotulo: "setores cadastrados", valor: ramais.length }] });
  if (manuais) areas.push({ titulo: "Manuais", icone: "janela", href: "/admin/manuais", numeros: [{ rotulo: "ferramentas cadastradas", valor: manuais.length }] });
  if (pedidos && confirmadas) areas.push({
    titulo: "Auditório", icone: "calendario", href: "/admin/reservas",
    numeros: [{ rotulo: "aguardando análise", valor: pedidos.length, tom: pedidos.length ? "alerta" : undefined }, { rotulo: "reservas futuras", valor: confirmadas.length }],
  });
  if (cadastros && contas) areas.push({
    titulo: "Usuários", icone: "pessoas", href: "/admin/usuarios",
    numeros: [{ rotulo: "aguardando aprovação", valor: cadastros.length, tom: cadastros.length ? "alerta" : undefined }, { rotulo: "contas ativas", valor: contas.filter((c) => c.ativo).length }],
  });

  const pendencias = [
    pedidos?.length && { href: "/admin/reservas", texto: `${pedidos.length} ${pedidos.length === 1 ? "pedido de reserva aguarda" : "pedidos de reserva aguardam"} análise` },
    cadastros?.length && { href: "/admin/usuarios", texto: `${cadastros.length} ${cadastros.length === 1 ? "cadastro aguarda" : "cadastros aguardam"} aprovação` },
  ].filter((p): p is { href: string; texto: string } => Boolean(p));

  return (
    <>
      <TituloGestao titulo={`Olá, ${u.nome.split(" ")[0]}`} texto="Acompanhe o portal e acesse as áreas que você administra." />

      {pendencias.length > 0 && (
        <section className="pendencias" aria-label="Pendências">
          {pendencias.map((p) => (
            <Link key={p.href} href={p.href} className="pendencia"><Icone nome="alerta" /><span>{p.texto}</span><Icone nome="seta" /></Link>
          ))}
        </section>
      )}

      <ul className="gestao-cartoes">
        {areas.map((a) => (
          <li key={a.href} className="gestao-cartao">
            <div className="gestao-cartao-topo">
              <span className="servico-icone"><Icone nome={a.icone} /></span>
              <h2>{a.titulo}</h2>
            </div>
            <dl className="numeros">
              {a.numeros.map((x) => (
                <div key={x.rotulo} className={x.tom ? `numero numero-${x.tom}` : "numero"}>
                  <dt>{x.rotulo}</dt><dd>{x.valor}</dd>
                </div>
              ))}
            </dl>
            <p className="gestao-cartao-acoes">
              {a.acao && <Link href={a.acao.href} className="botao botao-pequeno"><Icone nome="mais" />{a.acao.rotulo}</Link>}
              <Link href={a.href} className="link-seta">Abrir<Icone nome="seta" /></Link>
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
