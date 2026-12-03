import assert from "node:assert/strict";
import { test } from "node:test";
import { falhaDeAcao, lerId, lerDecisao, lerIdOpcional } from "../src/lib/formulario.ts";
import { ErroDeUso } from "../src/modules/usuarios/servico.ts";

test("aceita somente ids inteiros positivos dentro do limite do banco", () => {
  assert.equal(lerId("1"), 1);
  assert.equal(lerId("2147483647"), 2147483647);
  for (const ruim of [null, undefined, "", "0", "-1", "1.5", "1e3", " 1", "abc", "2147483648", "99999999999"]) {
    assert.throws(() => lerId(ruim), ErroDeUso, `deveria recusar ${String(ruim)}`);
  }
});

test("id opcional: vazio significa registro novo", () => {
  assert.equal(lerIdOpcional(null), undefined);
  assert.equal(lerIdOpcional(""), undefined);
  assert.equal(lerIdOpcional("7"), 7);
  assert.throws(() => lerIdOpcional("x"), ErroDeUso);
});

test("erros técnicos não chegam à tela", () => {
  const original = console.error;
  console.error = () => {};
  try {
    assert.deepEqual(falhaDeAcao(new ErroDeUso("Mensagem nossa")), { erro: "Mensagem nossa" });
    assert.deepEqual(falhaDeAcao(new Error("senha do banco: x"), "Falhou."), { erro: "Falhou." });
  } finally {
    console.error = original;
  }
});

test("lerDecisao aceita só aprovar ou recusar", () => {
  assert.equal(lerDecisao("aprovar"), true);
  assert.equal(lerDecisao("recusar"), false);
  for (const valor of [null, "", "APROVAR", "excluir"]) assert.throws(() => lerDecisao(valor), ErroDeUso);
});
