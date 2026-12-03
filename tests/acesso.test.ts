import assert from "node:assert/strict";
import { test } from "node:test";
import { conferirSenha, gerarHash } from "../src/modules/usuarios/senha.ts";
import { cadastrar, emailPermitido } from "../src/modules/usuarios/servico.ts";

test("senha guardada como hash e conferida", async () => {
  const hash = await gerarHash("uma senha de teste");
  assert.ok(!hash.includes("uma senha"));
  assert.equal(await conferirSenha("uma senha de teste", hash), true);
  assert.equal(await conferirSenha("outra senha", hash), false);
});

test("aceita somente o domínio configurado", () => {
  const dominios = ["sme.prefeitura.sp.gov.br"];
  assert.equal(emailPermitido(" Pessoa@SME.prefeitura.sp.gov.br ", dominios), true);
  assert.equal(emailPermitido("pessoa@exemplo.com", dominios), false);
  assert.equal(emailPermitido("a@b@sme.prefeitura.sp.gov.br", dominios), false);
});

test("cadastro: valida os dados antes de consultar o banco", async () => {
  const q = async () => { throw new Error("não deveria consultar"); };
  const D = ["sme.prefeitura.sp.gov.br"];
  const ok = { nome: "Maria Silva", setor: "TIC", email: "maria@sme.prefeitura.sp.gov.br", senha: "uma-senha-longa" };
  await assert.rejects(cadastrar(q, { ...ok, nome: "A" }, D), /nome/);
  await assert.rejects(cadastrar(q, { ...ok, setor: "" }, D), /setor/);
  await assert.rejects(cadastrar(q, { ...ok, email: "maria@exemplo.com" }, D), /e-mail/);
  await assert.rejects(cadastrar(q, { ...ok, senha: "curta" }, D), /senha/);
});
