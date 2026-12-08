import Link from "next/link";
import { CancelarReserva, Decidir, ExcluirReserva } from "@/components/FormulariosAdminReserva";
import { TituloGestao } from "@/components/Gestao";
import { Icone } from "@/components/Icones";
import { consulta } from "@/db";
import { exigirGestorAuditorio } from "@/lib/sessao";
import { porExtenso } from "@/modules/auditorio/calendario";
import { confirmadasFuturas, historico, pedidosPendentes, type Reserva, type ReservaHistorico } from "@/modules/auditorio/servico";

export const dynamic = "force-dynamic";
export const metadata = { title: "Auditório" };

function Dados({ r }: { r: Reserva }) {
  return (
    <p>
      <strong className="horas">{porExtenso(r.data, { weekday: "short", day: "2-digit", month: "2-digit" })}, {r.inicio} às {r.fim}</strong><br />
      {r.nome}, {r.setor}<br />
      <span className="data">Contato: {r.contato} · Código {r.codigo}</span><br />
      <span className="data">{r.recursos.join(", ") || "Sem recursos"}</span>
    </p>
  );
}

/** Data e horário por extenso, para a confirmação da exclusão. */
const quando = (r: Reserva) => `${porExtenso(r.data, { day: "2-digit", month: "2-digit" })}, das ${r.inicio} às ${r.fim}`;

const situacao = { confirmado: "Confirmada", recusado: "Recusada", cancelado: "Cancelada", pendente: "Sem análise" } as const;
const cor = { confirmado: "selo-verde", recusado: "selo-vermelho", cancelado: "", pendente: "selo-amarelo" } as const;

/** Quem decidiu e quem cancelou, quando o banco tiver registrado. */
function Responsaveis({ r }: { r: ReservaHistorico }) {
  const decisao = r.status === "recusado" ? "Recusada" : "Aprovada";
  return (
    <span className="data">
      {r.decididoPor && <>{decisao} por {r.decididoPor}{r.decididoEm && ` em ${r.decididoEm}`}. </>}
      {r.canceladoPor && <>Cancelada por {r.canceladoPor}{r.canceladoEm && ` em ${r.canceladoEm}`}.</>}
      {!r.decididoPor && !r.canceladoPor && "Sem registro de quem decidiu."}
    </span>
  );
}

export default async function Reservas() {
  await exigirGestorAuditorio();
  const [pendentes, confirmadas, encerradas] = await Promise.all([pedidosPendentes(consulta), confirmadasFuturas(consulta), historico(consulta)]);
  return (
    <>
      <TituloGestao titulo="Reservas do auditório" texto="Aprove ou recuse os pedidos. O sistema impede duas reservas confirmadas no mesmo horário. Para tirar uma reserva do calendário, mesmo que já tenha passado, use Excluir reserva.">
        <Link href="/auditorio" className="botao botao-claro"><Icone nome="calendario" />Ver calendário</Link>
      </TituloGestao>
      <div className="pilha">
        <section>
          <h2 className="gestao-subtitulo">Aguardando análise <span className={pendentes.length ? "selo selo-amarelo" : "selo"}>{pendentes.length}</span></h2>
          {pendentes.length === 0 ? (
            <div className="vazio"><Icone nome="check" /><strong>Nenhum pedido aguardando</strong></div>
          ) : (
            <ul className="lista">
              {pendentes.map((r) => <li key={r.id} className="pessoa"><Dados r={r} /><Decidir id={r.id} /></li>)}
            </ul>
          )}
        </section>
        <section>
          <h2 className="gestao-subtitulo">Próximas reservas confirmadas <span className="selo selo-verde">{confirmadas.length}</span></h2>
          {confirmadas.length === 0 ? (
            <div className="vazio"><Icone nome="calendario" /><strong>Nenhuma reserva confirmada</strong></div>
          ) : (
            <ul className="lista">
              {confirmadas.map((r) => (
                <li key={r.id} className="pessoa">
                  <Dados r={r} />
                  <div className="reserva-acoes"><CancelarReserva id={r.id} /><ExcluirReserva id={r.id} quando={quando(r)} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2 className="gestao-subtitulo">Histórico <span className="selo">{encerradas.length}</span></h2>
          <p className="ajuda">Reservas que já passaram, recusadas ou canceladas, da mais recente para a mais antiga (até 100).</p>
          {encerradas.length === 0 ? (
            <div className="vazio"><Icone nome="relogio" /><strong>Nenhuma reserva encerrada</strong></div>
          ) : (
            <ul className="lista">
              {encerradas.map((r) => (
                <li key={r.id} className="pessoa">
                  <Dados r={r} />
                  <div className="reserva-acoes">
                    <p><span className={`selo ${cor[r.status]}`}>{situacao[r.status]}</span> <Responsaveis r={r} /></p>
                    <ExcluirReserva id={r.id} quando={quando(r)} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
