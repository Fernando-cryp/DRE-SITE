import assert from "node:assert/strict";
import { test } from "node:test";
import { ipDoPedido, permitir, zerarLimites } from "../src/lib/limite.ts";
import { calculosEmUso, conferirSenha, gerarHash, SIMULTANEOS } from "../src/modules/usuarios/senha.ts";
import { numerosDaPaginacao } from "../src/components/Paginacao.tsx";
import { situacao } from "../src/modules/noticias/servico.ts";

test("limite por chave: bloqueia acima do máximo e libera depois da janela", () => {
  zerarLimites();
  const t0 = 1_000_000;
  for (let i = 0; i < 3; i++) assert.equal(permitir("entrar:1.2.3.4", 3, 60_000, t0 + i), true);
  assert.equal(permitir("entrar:1.2.3.4", 3, 60_000, t0 + 10), false);
  assert.equal(permitir("entrar:5.6.7.8", 3, 60_000, t0 + 10), true, "outro IP não é afetado");
  assert.equal(permitir("entrar:1.2.3.4", 3, 60_000, t0 + 60_001), true, "janela venceu");
});

test("IP: usa o último valor de X-Forwarded-For (o acrescentado pelo nosso proxy)", () => {
  assert.equal(ipDoPedido(new Headers({ "x-forwarded-for": "6.6.6.6, 10.0.0.5" })), "10.0.0.5");
  assert.equal(ipDoPedido(new Headers({ "x-forwarded-for": "10.0.0.7" })), "10.0.0.7");
  assert.equal(ipDoPedido(new Headers({ "x-real-ip": "10.0.0.8" })), "10.0.0.8");
  assert.equal(ipDoPedido(new Headers()), "local");
});

test("senhas: no máximo 2 cálculos de scrypt ao mesmo tempo, sem perder nenhum", async () => {
  let pico = 0;
  const vigia = setInterval(() => { pico = Math.max(pico, calculosEmUso()); }, 1);
  try {
    const hashes = await Promise.all(Array.from({ length: 5 }, (_, i) => gerarHash(`senha-numero-${i}`)));
    assert.equal(hashes.length, 5);
    assert.equal(await conferirSenha("senha-numero-3", hashes[3]!), true);
  } finally {
    clearInterval(vigia);
  }
  assert.ok(pico <= SIMULTANEOS, `pico de ${pico} cálculos simultâneos`);
  assert.equal(calculosEmUso(), 0, "todas as vagas foram devolvidas");
});

test("situação da notícia respeita publicação e data", () => {
  assert.equal(situacao({ publicado: true, visivel: true }), "publicada");
  assert.equal(situacao({ publicado: true, visivel: false }), "agendada");
  assert.equal(situacao({ publicado: false, visivel: false }), "rascunho");
});

test("paginação mostra primeira, última e vizinhas", () => {
  assert.deepEqual(numerosDaPaginacao(1, 1), [1]);
  assert.deepEqual(numerosDaPaginacao(1, 3), [1, 2, 3]);
  assert.deepEqual(numerosDaPaginacao(5, 10), [1, "…", 4, 5, 6, "…", 10]);
  assert.deepEqual(numerosDaPaginacao(10, 10), [1, "…", 9, 10]);
});
