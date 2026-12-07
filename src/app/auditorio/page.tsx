import type { Metadata } from "next";
import Link from "next/link";
import { CalendarioTeclado } from "@/components/CalendarioTeclado";
import { Foto } from "@/components/Foto";
import { CancelarPedido, FormularioPedido } from "@/components/FormulariosReserva";
import { Icone } from "@/components/Icones";
import { LinhaDoTempo } from "@/components/LinhaDoTempo";
import { Titulo } from "@/components/Titulo";
import { consulta } from "@/db";
import { usuarioAtual } from "@/lib/sessao";
import { dataValida, diasDoMes, diaUtil, FUNCIONAMENTO, hoje, outroMes, porExtenso, proximoDiaUtil } from "@/modules/auditorio/calendario";
import { meusPedidos, reservasDoMes, type Reserva } from "@/modules/auditorio/servico";

export const dynamic = "force-dynamic";

type Busca = { mes?: string; dia?: string };

export async function generateMetadata({ searchParams }: { searchParams: Promise<Busca> }): Promise<Metadata> {
  const { mes, dia } = await searchParams;
  return {
    title: "Auditório",
    description: "Agenda do auditório da DRE Pirituba/Jaraguá: consulte os horários ocupados e peça a reserva da sala.",
    alternates: { canonical: "/auditorio" },
    // "Próximo mês" gera endereços sem fim (?mes=...): não indexar nem seguir a partir deles.
    robots: mes || dia ? { index: false, follow: false } : undefined,
  };
}

const semana = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const rotulo = { pendente: "Aguardando análise", confirmado: "Confirmado", recusado: "Recusado", cancelado: "Cancelado" } as const;

export default async function Auditorio({ searchParams }: { searchParams: Promise<Busca> }) {
  const { mes: mesPedido, dia: diaPedido } = await searchParams;
  const usuario = await usuarioAtual();
  const atual = hoje();
  const dia = diaPedido && dataValida(diaPedido) ? diaPedido : undefined;
  const mes = dia?.slice(0, 7) ?? (mesPedido && dataValida(`${mesPedido}-01`) ? mesPedido : atual.slice(0, 7));
  const escolhido = dia ?? (mes === atual.slice(0, 7) ? atual : `${mes}-01`);

  const [doMes, pedidos] = await Promise.all([
    reservasDoMes(consulta, mes),
    usuario ? meusPedidos(consulta, usuario.id) : Promise.resolve([]),
  ]);
  const { vazios, dias } = diasDoMes(mes);
  const nomeDoMes = porExtenso(`${mes}-01`, { month: "long" });
  const doDia = doMes.filter((r) => r.data === escolhido);
  const agora = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(new Date());
  const emAberto = (r: Reserva) => (r.status === "pendente" || r.status === "confirmado") && (r.data > atual || (r.data === atual && r.fim > agora));
  const recursos = (r: Reserva) => r.recursos.join(", ") || "Sem recursos";

  return (
    <>
      <Titulo
        titulo="Auditório"
        texto={`Veja os horários ocupados e peça a reserva da sala, de ${FUNCIONAMENTO.dias}, ${FUNCIONAMENTO.horas}. Entre com a sua conta para pedir; o Gabinete confirma.`}
        acao={<>
          <p><strong>Escolha o dia no calendário</strong> e envie o pedido pelo formulário.</p>
          <a href="#pedir" className="botao"><Icone nome="calendario" />Pedir a sala</a>
        </>}
      />
      <div className="faixa secao colunas colunas-agenda">
        <div>
          <Foto arquivo="auditorio.jpg" descricao="Auditório da DRE" className="foto-sala" />
          <nav className="mes-topo" aria-label="Mudar de mês">
            <Link href={`/auditorio?mes=${outroMes(mes, -1)}`} scroll={false}>Mês anterior</Link>
            <h2>{porExtenso(`${mes}-01`, { month: "long", year: "numeric" })}</h2>
            <Link href={`/auditorio?mes=${outroMes(mes, 1)}`} scroll={false}>Próximo mês</Link>
          </nav>
          <CalendarioTeclado>
            {semana.map((s) => <span key={s} className="cal-semana">{s}</span>)}
            {Array.from({ length: vazios }, (_, i) => <span key={`v${i}`} />)}
            {dias.map((d) => {
              const n = doMes.filter((r) => r.data === d).length;
              const fechado = !diaUtil(d);
              // Texto oculto em vez de aria-label: o leitor de tela lê "3 de dezembro, 1 reserva",
              // começando pelo que aparece na tela (WCAG 2.5.3).
              return (
                <Link key={d} href={`/auditorio?dia=${d}`} scroll={false} data-dia={d}
                  className={`cal-dia${d < atual ? " passado" : ""}${fechado ? " fechado" : ""}${d === atual ? " hoje" : ""}`}
                  aria-current={d === escolhido ? "date" : undefined}>
                  {Number(d.slice(8))}
                  <span className="oculto"> de {nomeDoMes}{d === atual ? ", hoje" : ""}{fechado && n === 0 ? ", DRE fechada" : n === 0 ? ", sem reservas" : ","}</span>
                  {n > 0 && <small>{n}<span className="oculto"> {n === 1 ? "reserva" : "reservas"}</span></small>}
                </Link>
              );
            })}
            {/* Completa a última semana, para a grade não ficar aberta depois do último dia. */}
            {Array.from({ length: (7 - ((vazios + dias.length) % 7)) % 7 }, (_, i) => <span key={`f${i}`} />)}
          </CalendarioTeclado>
          <p className="legenda-calendario">Reservas de {FUNCIONAMENTO.dias}, {FUNCIONAMENTO.horas}; sábados e domingos aparecem em cinza. A borda amarela marca hoje; o número em verde mostra quantas reservas confirmadas o dia tem. No teclado, use as setas para andar entre os dias.</p>

          <section className="agenda-dia">
            <h2>{porExtenso(escolhido, { weekday: "long", day: "numeric", month: "long" })}</h2>
            {doDia.length === 0 ? (
              <p>{escolhido < atual ? "Não houve reservas neste dia."
                : !diaUtil(escolhido) ? `A DRE fica fechada aos sábados e domingos. O auditório pode ser reservado de ${FUNCIONAMENTO.dias}, ${FUNCIONAMENTO.horas}.`
                : `Nenhuma reserva confirmada. A sala está livre ${FUNCIONAMENTO.horas}.`}</p>
            ) : (
              <>
                <LinhaDoTempo reservas={doDia} />
                <ul className="lista">
                  {doDia.map((r) => (
                    <li key={r.id} className="pessoa">
                      <p><strong className="horas">{r.inicio} às {r.fim}</strong><br />{r.setor}<br />{recursos(r)}</p>
                    </li>
                  ))}
                </ul>
                {escolhido >= atual && <p className="ajuda">Os demais horários, {FUNCIONAMENTO.horas}, estão livres.</p>}
              </>
            )}
            {escolhido >= atual && diaUtil(escolhido) && <p className="acoes-editor"><a href="#pedir" className="botao botao-claro"><Icone nome="calendario" />Pedir este dia</a></p>}
          </section>
        </div>

        <div className="lateral">
          <section className="painel" id="pedir" tabIndex={-1}>
            <h2>Pedir a sala</h2>
            {usuario ? (
              <>
                <p className="ajuda">Em nome de {usuario.nome}, {usuario.setor} ({usuario.email}). O horário só fica reservado depois que o Gabinete aprovar.</p>
                <p className="ajuda">A sala pode ser pedida de {FUNCIONAMENTO.dias}, {FUNCIONAMENTO.horas}.</p>
                <FormularioPedido key={escolhido} data={proximoDiaUtil(escolhido >= atual ? escolhido : atual)} minimo={atual} />
              </>
            ) : (
              <>
                <p className="ajuda">Para pedir a sala você precisa de uma conta. O calendário é aberto para todos.</p>
                <p className="acoes-editor">
                  <Link href="/entrar" className="botao">Entrar</Link>
                  <Link href="/cadastro">Criar cadastro</Link>
                </p>
              </>
            )}
          </section>
          {usuario && (
            <section className="painel">
              <h2>Meus pedidos</h2>
              {pedidos.length === 0 && <p>Você não tem pedidos futuros.</p>}
              <ul className="minhas">
                {pedidos.map((r) => (
                  <li key={r.id}>
                    <p>
                      <Link href={`/auditorio?dia=${r.data}`} scroll={false}>{porExtenso(r.data, { day: "2-digit", month: "2-digit" })}</Link>
                      {`, ${r.inicio} às ${r.fim}. `}
                      <span className={`status ${r.status}`}>{rotulo[r.status]}</span>
                    </p>
                    {emAberto(r) && <CancelarPedido id={r.id} />}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
