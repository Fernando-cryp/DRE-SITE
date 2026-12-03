/**
 * Limite de tentativas por chave (ex.: IP) numa janela de tempo, em memória.
 * Complementa o limite por e-mail do banco: barra quem tenta muitos e-mails a partir do mesmo endereço.
 * O portal roda em um único processo (npm start); com vários processos cada um teria a própria contagem.
 */
const janelas = new Map<string, number[]>();
const MAXIMO_CHAVES = 20000;

export function permitir(chave: string, maximo: number, janelaMs: number, agora = Date.now()): boolean {
  const recentes = (janelas.get(chave) ?? []).filter((t) => agora - t < janelaMs);
  if (recentes.length >= maximo) {
    janelas.set(chave, recentes);
    return false;
  }
  recentes.push(agora);
  janelas.set(chave, recentes);
  if (janelas.size > MAXIMO_CHAVES) limpar(agora, janelaMs);
  return true;
}

function limpar(agora: number, janelaMs: number) {
  for (const [chave, tempos] of janelas) {
    if (tempos.every((t) => agora - t >= janelaMs)) janelas.delete(chave);
  }
}

/** Apenas para os testes. */
export const zerarLimites = () => janelas.clear();

/**
 * IP de quem fez o pedido. O portal escuta só em 127.0.0.1, atrás do proxy reverso (Caddy/IIS),
 * que informa o IP real em X-Forwarded-For. O último valor é o acrescentado pelo nosso proxy.
 */
export function ipDoPedido(cabecalhos: Headers): string {
  const encaminhado = cabecalhos.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean);
  return encaminhado?.at(-1) || cabecalhos.get("x-real-ip") || "local";
}
