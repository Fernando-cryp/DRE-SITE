import { ErroDeUso } from "@/modules/usuarios/servico";

/** Resultado padrão das Server Actions mostrado na tela. */
export type RetornoAcao = { erro?: string; ok?: string };

const MAIOR_ID = 2147483647; // limite do tipo integer do PostgreSQL

/** Lê um id numérico do formulário; qualquer outro valor vira mensagem de erro, sem chegar ao banco. */
export function lerId(valor: FormDataEntryValue | null | undefined): number {
  const id = typeof valor === "string" && /^\d{1,10}$/.test(valor) ? Number(valor) : 0;
  if (id < 1 || id > MAIOR_ID) throw new ErroDeUso("Registro inválido. Recarregue a página e tente de novo.");
  return id;
}

/** Lê a decisão de um pedido: true para "aprovar", false para "recusar"; outro valor vira mensagem de erro. */
export function lerDecisao(valor: FormDataEntryValue | null | undefined): boolean {
  if (valor !== "aprovar" && valor !== "recusar") throw new ErroDeUso("Escolha aprovar ou recusar.");
  return valor === "aprovar";
}

/** Id opcional: ausente ou vazio indica um registro novo. */
export const lerIdOpcional = (valor: FormDataEntryValue | null) => (valor === null || valor === "" ? undefined : lerId(valor));

/** Mostra só mensagens escritas por nós; detalhes técnicos vão para o log do servidor. */
export function falhaDeAcao(erro: unknown, padrao = "Não foi possível concluir. Tente novamente."): RetornoAcao {
  if (erro instanceof ErroDeUso) return { erro: erro.message };
  console.error(erro);
  return { erro: padrao };
}
