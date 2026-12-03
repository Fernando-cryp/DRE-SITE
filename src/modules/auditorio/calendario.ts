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
