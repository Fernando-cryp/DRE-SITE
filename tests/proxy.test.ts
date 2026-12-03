import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { proxy } from "../src/proxy.ts";

const resposta = (caminho: string) => proxy(new NextRequest(`http://localhost${caminho}`));
const csp = (caminho: string) => resposta(caminho).headers.get("content-security-policy");

test("páginas e o PDF dos tutoriais recebem a CSP com nonce", () => {
  assert.match(csp("/") ?? "", /script-src 'self' 'nonce-/);
  assert.match(csp("/tutoriais/como-abrir-um-ticket") ?? "", /'nonce-/);
  assert.match(csp("/tutoriais/como-abrir-um-ticket/pdf") ?? "", /'nonce-/);
});

test("capa de notícia: CSP de arquivo (sandbox), inclusive nas respostas de erro da rota", () => {
  assert.equal(csp("/noticias/aviso/capa"), "default-src 'none'; sandbox");
});

test("com HTTPS, o HSTS vale também para a capa", () => {
  const anterior = process.env.APP_URL;
  process.env.APP_URL = "https://portal.exemplo";
  try {
    for (const caminho of ["/", "/noticias/aviso/capa"]) {
      assert.equal(resposta(caminho).headers.get("strict-transport-security"), "max-age=31536000", caminho);
    }
  } finally {
    if (anterior === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = anterior;
  }
});
