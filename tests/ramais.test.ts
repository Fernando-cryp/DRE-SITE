import assert from "node:assert/strict";
import { test } from "node:test";
import { salvar } from "../src/modules/ramais/servico.ts";

test("valida e padroniza os ramais antes de gravar", async () => {
  const gravados: unknown[][] = [];
  const q = async (sql: string, v: unknown[] = []) => { if (sql.startsWith("INSERT")) gravados.push(v); return []; };
  await salvar(q, { setor: "  Setor   Teste ", numeros: "0001/0002 ; 0003" });
  assert.deepEqual(gravados, [["Setor Teste", "0001, 0002, 0003"]]);
  await assert.rejects(salvar(q, { setor: "", numeros: "0001" }), /setor/);
  await assert.rejects(salvar(q, { setor: "Setor", numeros: "abc" }), /números/);
  await assert.rejects(salvar(q, { setor: "Setor", numeros: " " }), /números/);
});
