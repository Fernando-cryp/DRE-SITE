import assert from "node:assert/strict";
import { test } from "node:test";
import { saiDaPagina } from "../src/lib/aviso-ao-sair.ts";

const clique = { botao: 0, ctrl: false, meta: false, shift: false, alt: false };
const link = (href: string, extra: { target?: string; download?: boolean } = {}) => ({ href, target: extra.target ?? "", download: extra.download ?? false });
const aqui = "https://portal.exemplo/admin/noticias/novo";

test("clique comum em link para outra página do portal pede confirmação", () => {
  assert.equal(saiDaPagina(link("https://portal.exemplo/admin/noticias"), clique, aqui), true);
  assert.equal(saiDaPagina(link("https://outro.site/"), clique, aqui), true);
});

test("não pede confirmação quando a página atual continua aberta", () => {
  assert.equal(saiDaPagina(link("https://portal.exemplo/ajuda", { target: "_blank" }), clique, aqui), false, "nova aba");
  assert.equal(saiDaPagina(link("https://portal.exemplo/a.pdf", { download: true }), clique, aqui), false, "download");
  assert.equal(saiDaPagina(link("https://portal.exemplo/x"), { ...clique, ctrl: true }, aqui), false, "Ctrl+clique abre outra aba");
  assert.equal(saiDaPagina(link("https://portal.exemplo/x"), { ...clique, botao: 1 }, aqui), false, "botão do meio");
  assert.equal(saiDaPagina(link(`${aqui}#texto`), clique, aqui), false, "âncora na mesma página");
  assert.equal(saiDaPagina(link("mailto:tic@exemplo"), clique, aqui), false, "e-mail");
});
