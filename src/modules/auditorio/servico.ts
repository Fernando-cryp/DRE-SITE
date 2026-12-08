import { randomBytes } from "node:crypto";
import { ErroDeUso, sim, type Consulta, type Usuario } from "../usuarios/servico.ts";
import { dataValida, foraDoFuncionamento, horaValida } from "./calendario.ts";

export type Status = "pendente" | "confirmado" | "recusado" | "cancelado";
export type Reserva = {
  id: number; nome: string; setor: string; contato: string; codigo: string; data: string; inicio: string; fim: string;
  recursos: string[]; status: Status;
};
export type Pedido = { data: string; inicio: string; fim: string; projetor: boolean; microfone: boolean; computador: boolean };

const AGORA_SP = "(now() AT TIME ZONE 'America/Sao_Paulo')";
const limpar = (t: string) => t.trim().replace(/\s+/g, " ");
const LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

const COLUNAS = `r.id, r.nome, r.setor, r.contato, r.codigo, to_char(r.data, 'YYYY-MM-DD') AS data,
  to_char(r.inicio, 'HH24:MI') AS inicio, to_char(r.fim, 'HH24:MI') AS fim,
  r.projetor, r.microfone, r.computador, r.status`;
const SELECAO = `SELECT ${COLUNAS} FROM reservas r`;

function ler(l: Record<string, any>): Reserva {
  return {
    id: Number(l.id), nome: l.nome, setor: l.setor, contato: l.contato, codigo: l.codigo,
    data: l.data, inicio: l.inicio, fim: l.fim, status: l.status,
    recursos: [["Projetor", l.projetor], ["Microfone", l.microfone], ["Computador", l.computador]]
      .filter(([, marcado]) => sim(marcado)).map(([nome]) => nome as string),
  };
}

const novoCodigo = () => Array.from(randomBytes(8), (b) => LETRAS[b % LETRAS.length]).join("");

/** Registra um pedido da pessoa que está logada. Ele só ocupa o horário depois de aprovado. */
export async function solicitar(q: Consulta, usuario: Usuario, p: Pedido) {
  const { data, inicio, fim } = p;
  if (!dataValida(data) || !horaValida(inicio) || !horaValida(fim)) throw new ErroDeUso("Informe data, início e fim.");
  if (fim <= inicio) throw new ErroDeUso("O horário final deve ser depois do inicial.");
  const fora = foraDoFuncionamento(data, inicio, fim);
  if (fora) throw new ErroDeUso(fora);
  const [momento] = await q(`SELECT ($1::date + $2::time) > ${AGORA_SP} AS futuro`, [data, inicio]);
  if (!sim(momento!.futuro)) throw new ErroDeUso("Escolha um horário que ainda não passou.");

  const [ocupado] = await q(
    `SELECT 1 AS x FROM reservas WHERE status = 'confirmado'
       AND tsrange(data + inicio, data + fim) && tsrange($1::date + $2::time, $1::date + $3::time) LIMIT 1`,
    [data, inicio, fim],
  );
  if (ocupado) throw new ErroDeUso("Esse horário já está ocupado. Escolha outro.");

  // Freio contra abuso: no máximo 3 pedidos aguardando por pessoa.
  const [fila] = await q("SELECT count(*) AS meus FROM reservas WHERE status = 'pendente' AND usuario_id = $1", [usuario.id]);
  if (Number(fila!.meus) >= 3) throw new ErroDeUso("Você já tem 3 pedidos aguardando análise. Espere a resposta ou cancele um deles.");

  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const [linha] = await q(
      `INSERT INTO reservas (usuario_id, nome, setor, contato, codigo, data, inicio, fim, projetor, microfone, computador)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) ON CONFLICT (codigo) DO NOTHING RETURNING id`,
      [usuario.id, usuario.nome, usuario.setor, usuario.email, novoCodigo(), data, inicio, fim, p.projetor, p.microfone, p.computador],
    );
    if (linha) return Number(linha.id);
  }
  throw new ErroDeUso("Não foi possível registrar o pedido. Tente novamente.");
}

/** Quem fez o pedido cancela o próprio pedido, antes de ele terminar. */
export async function cancelarPedido(q: Consulta, usuario: Usuario, id: number) {
  if (!Number.isInteger(id) || id < 1) throw new ErroDeUso("Pedido inválido.");
  const [linha] = await q(
    `UPDATE reservas SET status = 'cancelado', cancelado_em = now(), cancelado_por = $2
     WHERE id = $1 AND usuario_id = $2 AND status IN ('pendente', 'confirmado') AND (data + fim) > ${AGORA_SP} RETURNING id`,
    [id, usuario.id],
  );
  if (!linha) throw new ErroDeUso("Não foi possível cancelar este pedido.");
}

/** Próximos pedidos da pessoa, com a situação de cada um. */
export async function meusPedidos(q: Consulta, usuarioId: number) {
  const linhas = await q(`${SELECAO} WHERE r.usuario_id = $1 AND (r.data + r.fim) > ${AGORA_SP} ORDER BY r.data, r.inicio LIMIT 30`, [usuarioId]);
  return linhas.map(ler);
}

const conflito = (e: unknown) => (e as { code?: string })?.code === "23P01" || /sem_sobreposicao/.test(String((e as Error)?.message));

/** Administrador aprova ou recusa. O banco impede aprovar dois pedidos no mesmo horário. */
export async function decidir(q: Consulta, administradorId: number, id: number, aprovar: boolean) {
  if (!Number.isInteger(id) || id < 1) throw new ErroDeUso("Pedido inválido.");
  let linha;
  try {
    [linha] = await q(
      `UPDATE reservas SET status = $3, decidido_em = now(), decidido_por = $2
       WHERE id = $1 AND status = 'pendente' AND (data + fim) > ${AGORA_SP} RETURNING id`,
      [id, administradorId, aprovar ? "confirmado" : "recusado"],
    );
  } catch (erro) {
    if (conflito(erro)) throw new ErroDeUso("Já existe uma reserva confirmada nesse horário. Recuse este pedido ou cancele a outra reserva.");
    throw erro;
  }
  if (!linha) throw new ErroDeUso("Este pedido não está mais aguardando análise.");
}

export async function cancelarComoAdministrador(q: Consulta, administradorId: number, id: number) {
  if (!Number.isInteger(id) || id < 1) throw new ErroDeUso("Reserva inválida.");
  const [linha] = await q(
    `UPDATE reservas SET status = 'cancelado', cancelado_em = now(), cancelado_por = $2
     WHERE id = $1 AND status IN ('pendente', 'confirmado') AND (data + fim) > ${AGORA_SP} RETURNING id`,
    [id, administradorId],
  );
  if (!linha) throw new ErroDeUso("Não foi possível cancelar esta reserva.");
}

/** Reservas confirmadas do mês (é o que todos veem no calendário). */
export async function reservasDoMes(q: Consulta, mes: string) {
  const linhas = await q(
    `${SELECAO} WHERE r.status = 'confirmado' AND r.data >= $1::date AND r.data < $1::date + interval '1 month'
     ORDER BY r.data, r.inicio`,
    [`${mes}-01`],
  );
  return linhas.map(ler);
}

export async function pedidosPendentes(q: Consulta) {
  const linhas = await q(`${SELECAO} WHERE r.status = 'pendente' AND (r.data + r.fim) > ${AGORA_SP} ORDER BY r.data, r.inicio`);
  return linhas.map(ler);
}

export async function confirmadasFuturas(q: Consulta) {
  const linhas = await q(`${SELECAO} WHERE r.status = 'confirmado' AND (r.data + r.fim) > ${AGORA_SP} ORDER BY r.data, r.inicio LIMIT 50`);
  return linhas.map(ler);
}

export type ReservaHistorico = Reserva & { decididoPor: string | null; decididoEm: string | null; canceladoPor: string | null; canceladoEm: string | null };

const QUANDO = (coluna: string) => `to_char(${coluna} AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI')`;

/**
 * Reservas encerradas (já passaram, recusadas ou canceladas), da encerrada mais recentemente para a mais antiga,
 * com quem decidiu e quem cancelou. Somente leitura: os dados já são gravados ao decidir e cancelar.
 */
export async function historico(q: Consulta, limite = 100): Promise<ReservaHistorico[]> {
  const linhas = await q(
    `SELECT ${COLUNAS},
       d.nome AS decidido_por_nome, ${QUANDO("r.decidido_em")} AS decidido_em,
       c.nome AS cancelado_por_nome, ${QUANDO("r.cancelado_em")} AS cancelado_em
     FROM reservas r
     LEFT JOIN usuarios d ON d.id = r.decidido_por
     LEFT JOIN usuarios c ON c.id = r.cancelado_por
     WHERE r.status IN ('recusado', 'cancelado') OR (r.data + r.fim) <= ${AGORA_SP}
     ORDER BY COALESCE(r.cancelado_em, r.decidido_em, (r.data + r.fim) AT TIME ZONE 'America/Sao_Paulo') DESC, r.id DESC LIMIT $1`,
    [limite],
  );
  return linhas.map((l) => ({
    ...ler(l),
    decididoPor: l.decidido_por_nome ?? null, decididoEm: l.decidido_em ?? null,
    canceladoPor: l.cancelado_por_nome ?? null, canceladoEm: l.cancelado_em ?? null,
  }));
}

/**
 * Exclui a reserva de vez, em qualquer situação: passada, em andamento, futura, recusada ou cancelada.
 * Feito à mão pelo gestor, para tirar do calendário e do histórico o que não deve ficar marcado. Nada é excluído sozinho.
 */
export async function excluirReserva(q: Consulta, id: number) {
  if (!Number.isInteger(id) || id < 1) throw new ErroDeUso("Reserva inválida.");
  const [linha] = await q("DELETE FROM reservas WHERE id = $1 RETURNING id", [id]);
  if (!linha) throw new ErroDeUso("Esta reserva já foi excluída.");
}
