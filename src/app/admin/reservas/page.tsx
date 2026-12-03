import Link from "next/link";
import { CancelarReserva, Decidir } from "@/components/FormulariosAdminReserva";
import { TituloGestao } from "@/components/Gestao";
import { Icone } from "@/components/Icones";
import { consulta } from "@/db";
import { exigirAdministrador } from "@/lib/sessao";
import { porExtenso } from "@/modules/auditorio/calendario";
import { confirmadasFuturas, pedidosPendentes, type Reserva } from "@/modules/auditorio/servico";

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

export default async function Reservas() {
  await exigirAdministrador();
  const [pendentes, confirmadas] = await Promise.all([pedidosPendentes(consulta), confirmadasFuturas(consulta)]);
  return (
    <>
      <TituloGestao titulo="Reservas do auditório" texto="Aprove ou recuse os pedidos. O sistema impede duas reservas confirmadas no mesmo horário.">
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
              {confirmadas.map((r) => <li key={r.id} className="pessoa"><Dados r={r} /><CancelarReserva id={r.id} /></li>)}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
