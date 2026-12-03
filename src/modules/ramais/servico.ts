import { ErroDeUso, type Consulta } from "../usuarios/servico.ts";

export const TRONCO = "3397-6800";
export type Ramal = { id: number; setor: string; numeros: string };

const ler = (l: Record<string, any>): Ramal => ({ id: Number(l.id), setor: String(l.setor), numeros: String(l.numeros) });

/** Busca por setor ou número, sem diferenciar maiúsculas e acentos. */
export async function listar(q: Consulta, busca = "") {
  const termo = `%${busca.trim().replace(/[\\%_]/g, "\\$&")}%`;
  const linhas = await q(
    "SELECT id, setor, numeros FROM ramais WHERE unaccent(setor || ' ' || numeros) ILIKE unaccent($1) ORDER BY lower(unaccent(setor))",
    [termo],
  );
  return linhas.map(ler);
}

/** Cria (sem id) ou altera um setor. */
export async function salvar(q: Consulta, d: { id?: number; setor: string; numeros: string }) {
  const setor = d.setor.trim().replace(/\s+/g, " ");
  const partes = d.numeros.split(/[,;/]/).map((n) => n.trim()).filter(Boolean);
  if (!setor || setor.length > 80) throw new ErroDeUso("Informe o nome do setor (até 80 letras).");
  if (!partes.length || partes.length > 20 || partes.some((n) => !/^\d{3,5}$/.test(n))) {
    throw new ErroDeUso("Informe os ramais só com números, separados por vírgula. Exemplo de formato: 0000, 0001.");
  }
  const [repetido] = await q("SELECT id FROM ramais WHERE lower(setor) = lower($1) AND id <> $2", [setor, d.id ?? 0]);
  if (repetido) throw new ErroDeUso("Esse setor já está na lista.");
  const numeros = partes.join(", ");
  if (d.id) await q("UPDATE ramais SET setor = $2, numeros = $3 WHERE id = $1", [d.id, setor, numeros]);
  else await q("INSERT INTO ramais (setor, numeros) VALUES ($1, $2)", [setor, numeros]);
}

export async function excluir(q: Consulta, id: number) {
  if (Number.isInteger(id) && id > 0) await q("DELETE FROM ramais WHERE id = $1", [id]);
}
