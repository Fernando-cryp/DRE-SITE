import assert from "node:assert/strict";
import { test } from "node:test";
import { dataValida, diasDoMes, hoje, outroMes } from "../src/modules/auditorio/calendario.ts";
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
});
