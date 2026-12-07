const doisDigitos = (n: number) => String(n).padStart(2, "0");

/** Data de hoje em São Paulo, no formato AAAA-MM-DD. */
export function hoje(agora = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(agora);
}

export function dataValida(data: string) {
  if (!/^20\d\d-\d\d-\d\d$/.test(data)) return false;
  const d = new Date(`${data}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(data);
}

/**
 * Horário em que a DRE está aberta e o auditório pode ser reservado (informado pela DRE em 07/12/2026):
 * segunda a sexta, das 7h às 18h; sábado e domingo, fechado.
 */
export const FUNCIONAMENTO = { abre: "07:00", fecha: "18:00", horas: "das 7h às 18h", dias: "segunda a sexta" } as const;

/** Segunda a sexta. */
export const diaUtil = (data: string) => { const d = new Date(`${data}T12:00:00Z`).getUTCDay(); return d >= 1 && d <= 5; };

/** O próprio dia, se for útil, ou o próximo dia útil. */
export function proximoDiaUtil(data: string) {
  const d = new Date(`${data}T12:00:00Z`);
  while (![1, 2, 3, 4, 5].includes(d.getUTCDay())) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** Por que um pedido está fora do horário da DRE, ou null se está dentro. Horas no formato HH:MM. */
export function foraDoFuncionamento(data: string, inicio: string, fim: string) {
  if (!diaUtil(data)) return "A DRE fica fechada aos sábados e domingos. Escolha um dia de segunda a sexta.";
  if (inicio < FUNCIONAMENTO.abre || fim > FUNCIONAMENTO.fecha) return `Escolha um horário ${FUNCIONAMENTO.horas}, quando a DRE está aberta.`;
  return null;
}

export const horaValida = (hora: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(hora);

export function outroMes(mes: string, passo: number) {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(a!, m! - 1 + passo, 1));
  return `${d.getUTCFullYear()}-${doisDigitos(d.getUTCMonth() + 1)}`;
}

/** Posições vazias antes do dia 1 (semana começando no domingo) e os dias do mês. */
export function diasDoMes(mes: string) {
  const [a, m] = mes.split("-").map(Number);
  const vazios = new Date(Date.UTC(a!, m! - 1, 1)).getUTCDay();
  const total = new Date(Date.UTC(a!, m!, 0)).getUTCDate();
  return { vazios, dias: Array.from({ length: total }, (_, i) => `${mes}-${doisDigitos(i + 1)}`) };
}

export function porExtenso(data: string, opcoes: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("pt-BR", { ...opcoes, timeZone: "UTC" }).format(new Date(`${data}T12:00:00Z`));
}

const minutos = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));
const redondo = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Faixa de horas do dia (7h às 18h, o horário da DRE, ampliada se alguma reserva antiga sair dela) e a posição de cada
 * reserva em porcentagem, para desenhar a linha do tempo do auditório.
 */
export function linhaDoTempo(reservas: { inicio: string; fim: string }[]) {
  const inicio = Math.min(7, ...reservas.map((r) => Math.floor(minutos(r.inicio) / 60)));
  const fim = Math.max(18, ...reservas.map((r) => Math.ceil(minutos(r.fim) / 60)));
  const total = (fim - inicio) * 60;
  const marcas: number[] = [];
  for (let h = inicio; h < fim; h += 3) marcas.push(h);
  marcas.push(fim);
  const blocos = reservas.map((r) => ({
    esquerda: redondo(((minutos(r.inicio) - inicio * 60) / total) * 100),
    largura: redondo(((minutos(r.fim) - minutos(r.inicio)) / total) * 100),
  }));
  return { inicio, fim, marcas, blocos };
}

/** Dia para onde o foco vai com as setas, Home e End no calendário; null se sairia do mês. */
export function diaVizinho(data: string, tecla: string): string | null {
  const d = new Date(`${data}T12:00:00Z`);
  const semana = d.getUTCDay();
  const passo: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -semana, End: 6 - semana };
  if (!(tecla in passo)) return null;
  const mes = data.slice(0, 7);
  const { dias } = diasDoMes(mes);
  d.setUTCDate(d.getUTCDate() + passo[tecla]!);
  const alvo = d.toISOString().slice(0, 10);
  if (alvo.startsWith(mes)) return alvo;
  // Home e End param no primeiro ou no último dia do mês; as setas não saem dele.
  if (tecla === "Home") return dias[0]!;
  if (tecla === "End") return dias.at(-1)!;
  return null;
}
