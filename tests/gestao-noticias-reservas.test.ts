import assert from "node:assert/strict";
import { test } from "node:test";
import { excluirReserva } from "../src/modules/auditorio/servico.ts";
import { trocarCategoria } from "../src/modules/noticias/servico.ts";

/** Banco falso: registra as consultas e responde conforme a função passada. */
function banco(responder: (sql: string, valores: unknown[]) => Record<string, unknown>[]) {
  const feitas: { sql: string; valores: unknown[] }[] = [];
  const q = async (sql: string, valores: unknown[] = []) => { feitas.push({ sql, valores }); return responder(sql, valores); };
  return { q, feitas };
}

test("trocar categoria: muda só a categoria e devolve o nome", async () => {
  const { q, feitas } = banco((sql) => (sql.startsWith("SELECT nome FROM categorias") ? [{ nome: "Pedagógico" }] : [{ id: 7 }]));
  assert.equal(await trocarCategoria(q, 3, 7, 2), "Pedagógico");
  const update = feitas.find((f) => f.sql.startsWith("UPDATE noticias"))!;
  assert.match(update.sql, /SET categoria_id = \$2, atualizado_por = \$3, atualizado_em = now\(\) WHERE id = \$1/);
  assert.doesNotMatch(update.sql, /titulo|texto|capa|publicad/, "não mexe em mais nada da notícia");
  assert.deepEqual(update.valores, [7, 2, 3]);
});

test("trocar categoria: recusa categoria inexistente e notícia que não existe", async () => {
  await assert.rejects(trocarCategoria(banco(() => []).q, 3, 7, 99), /Escolha uma categoria/);
  const semNoticia = banco((sql) => (sql.startsWith("SELECT") ? [{ nome: "Avisos" }] : []));
  await assert.rejects(trocarCategoria(semNoticia.q, 3, 70, 1), /não encontrada/);
  await assert.rejects(trocarCategoria(banco(() => { throw new Error("não deveria consultar"); }).q, 3, 0, 1), /inválida/);
});

test("excluir reserva: apaga qualquer reserva pelo id, sem filtrar por data ou situação", async () => {
  const { q, feitas } = banco(() => [{ id: 5 }]);
  await excluirReserva(q, 5);
  assert.equal(feitas.length, 1);
  assert.equal(feitas[0]!.sql, "DELETE FROM reservas WHERE id = $1 RETURNING id");
  assert.deepEqual(feitas[0]!.valores, [5]);
  await assert.rejects(excluirReserva(banco(() => []).q, 5), /já foi excluída/);
  await assert.rejects(excluirReserva(banco(() => { throw new Error("não deveria consultar"); }).q, -1), /inválida/);
});
