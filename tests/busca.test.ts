import assert from "node:assert/strict";
import { test } from "node:test";
import { combinaBusca } from "../src/lib/texto.ts";

test("busca em texto: todas as palavras, sem diferenciar maiúsculas e acentos", () => {
  assert.equal(combinaBusca("Impressoras", "impressora"), true);
  assert.equal(combinaBusca("Rede e internet", "INTERNET rede"), true);
  assert.equal(combinaBusca("E-mail institucional", "instituciónal"), true);
  assert.equal(combinaBusca("Computadores", "impressora"), false);
  assert.equal(combinaBusca("Rede e internet", "rede impressora"), false);
});

test("busca em texto: termo vazio não combina com nada", () => {
  assert.equal(combinaBusca("Impressoras", ""), false);
  assert.equal(combinaBusca("Impressoras", "   "), false);
});
