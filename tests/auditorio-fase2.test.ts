import assert from "node:assert/strict";
import { test } from "node:test";
import { diaVizinho, linhaDoTempo } from "../src/modules/auditorio/calendario.ts";
import { historico } from "../src/modules/auditorio/servico.ts";

test("linha do tempo: das 7h às 18h (horário da DRE), com a posição de cada reserva", () => {
  const l = linhaDoTempo([{ inicio: "08:00", fim: "10:30" }, { inicio: "14:00", fim: "15:00" }]);
  assert.deepEqual([l.inicio, l.fim], [7, 18]);
  assert.deepEqual(l.marcas, [7, 10, 13, 16, 18]);
  // 11 horas = 660 minutos: 08:00 começa em 60/660; 2h30 ocupa 150/660.
  assert.deepEqual(l.blocos[0], { esquerda: 9.091, largura: 22.727 });
  assert.deepEqual(l.blocos[1], { esquerda: 63.636, largura: 9.091 });
});

test("linha do tempo: amplia a faixa para reservas fora do horário comum", () => {
  const l = linhaDoTempo([{ inicio: "06:30", fim: "08:00" }, { inicio: "21:00", fim: "23:15" }]);
  assert.deepEqual([l.inicio, l.fim], [6, 24]);
  assert.equal(l.blocos[0]!.esquerda, 2.778);
  assert.equal(l.blocos[1]!.esquerda + l.blocos[1]!.largura <= 100, true);
  assert.equal(l.marcas.at(-1), 24, "a última hora sempre tem rótulo");
  assert.deepEqual(linhaDoTempo([{ inicio: "06:00", fim: "08:00" }]).marcas, [6, 9, 12, 15, 18]);
});

test("setas do calendário: dia vizinho dentro do mês", () => {
  // Dezembro de 2026 começa numa terça (dia 1); dia 3 é quinta.
  assert.equal(diaVizinho("2026-12-03", "ArrowRight"), "2026-12-04");
  assert.equal(diaVizinho("2026-12-03", "ArrowLeft"), "2026-12-02");
  assert.equal(diaVizinho("2026-12-03", "ArrowDown"), "2026-12-10");
  assert.equal(diaVizinho("2026-12-10", "ArrowUp"), "2026-12-03");
  assert.equal(diaVizinho("2026-12-03", "Home"), "2026-12-01", "domingo é dia 29/11: fica no 1º dia do mês");
  assert.equal(diaVizinho("2026-12-10", "Home"), "2026-12-06");
  assert.equal(diaVizinho("2026-12-10", "End"), "2026-12-12");
  assert.equal(diaVizinho("2026-12-30", "End"), "2026-12-31");
  // Sem sair do mês: o foco fica onde está.
  assert.equal(diaVizinho("2026-12-01", "ArrowLeft"), null);
  assert.equal(diaVizinho("2026-12-28", "ArrowDown"), null);
  assert.equal(diaVizinho("2026-12-03", "Enter"), null);
});

test("histórico de reservas: só leitura, com quem decidiu e quem cancelou", async () => {
  const sqls: string[] = [];
  const linha = {
    id: "9", nome: "Ana", setor: "RH", contato: "ana@x", codigo: "ABC", data: "2026-11-20", inicio: "09:00", fim: "10:00",
    projetor: true, microfone: false, computador: false, status: "recusado", decidido_por_nome: "Carlos",
    decidido_em: "20/11/2026 08:15", cancelado_por_nome: null, cancelado_em: null,
  };
  const q = async (sql: string) => { sqls.push(sql); return [linha]; };
  const [r] = await historico(q);
  assert.equal(r!.status, "recusado");
  assert.deepEqual(r!.recursos, ["Projetor"]);
  assert.deepEqual([r!.decididoPor, r!.decididoEm, r!.canceladoPor, r!.canceladoEm], ["Carlos", "20/11/2026 08:15", null, null]);
  assert.match(sqls[0]!, /^\s*SELECT/);
  assert.match(sqls[0]!, /LEFT JOIN usuarios/);
  assert.match(sqls[0]!, /LIMIT/);
  assert.ok(sqls[0]!.includes("ORDER BY COALESCE(r.cancelado_em, r.decidido_em"), "ordena pelo encerramento, não pela data marcada");
});
