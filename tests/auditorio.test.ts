import assert from "node:assert/strict";
import { test } from "node:test";
import { dataValida, diasDoMes, diaUtil, foraDoFuncionamento, hoje, outroMes, proximoDiaUtil } from "../src/modules/auditorio/calendario.ts";
import { solicitar } from "../src/modules/auditorio/servico.ts";

test("calendário", () => {
  assert.equal(dataValida("2027-02-28"), true);
  assert.equal(dataValida("2027-02-30"), false);
  assert.equal(outroMes("2026-12", 1), "2027-01");
  assert.equal(outroMes("2027-01", -1), "2026-12");
  assert.equal(diasDoMes("2026-12").dias.length, 31);
  assert.equal(diasDoMes("2026-12").vazios, 2);
  assert.equal(hoje(new Date("2026-12-02T01:00:00Z")), "2026-12-01");
});

test("pedido de reserva: valida os campos antes de consultar o banco", async () => {
  const q = async () => { throw new Error("não deveria consultar"); };
  const eu = { id: 1, nome: "Maria Silva", email: "maria@sme.prefeitura.sp.gov.br", setor: "TIC", administrador: false, editorTic: false, editorNoticias: false };
  const base = { data: "2099-03-10", inicio: "09:00", fim: "10:00", projetor: false, microfone: false, computador: false };
  await assert.rejects(solicitar(q, eu, { ...base, data: "2099-02-30" }), /Informe data/);
  await assert.rejects(solicitar(q, eu, { ...base, inicio: "11:00" }), /depois/);
  // Fora do horário da DRE (segunda a sexta, 7h às 18h): recusado antes de consultar o banco.
  await assert.rejects(solicitar(q, eu, { ...base, data: "2099-03-14" }), /sábados e domingos/);
  await assert.rejects(solicitar(q, eu, { ...base, inicio: "06:30" }), /das 7h às 18h/);
  await assert.rejects(solicitar(q, eu, { ...base, inicio: "17:00", fim: "18:30" }), /das 7h às 18h/);
});

test("horário da DRE: segunda a sexta, das 7h às 18h", () => {
  // 2026-12-07 é segunda; 2026-12-11, sexta; 12 e 13, sábado e domingo.
  assert.equal(diaUtil("2026-12-07"), true);
  assert.equal(diaUtil("2026-12-11"), true);
  assert.equal(diaUtil("2026-12-12"), false);
  assert.equal(diaUtil("2026-12-13"), false);
  assert.equal(proximoDiaUtil("2026-12-12"), "2026-12-14");
  assert.equal(proximoDiaUtil("2026-12-09"), "2026-12-09");
  assert.equal(foraDoFuncionamento("2026-12-07", "07:00", "18:00"), null, "o horário inteiro vale");
  assert.match(foraDoFuncionamento("2026-12-07", "18:00", "19:00") ?? "", /7h às 18h/);
});
