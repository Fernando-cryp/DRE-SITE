import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { apagarPdf, lerPdf, salvarPdf } from "../src/modules/tutoriais/arquivos.ts";
import { criarSlug } from "../src/modules/tutoriais/servico.ts";

test("endereço do tutorial", () => {
  assert.equal(criarSlug("Impressão: não funciona!"), "impressao-nao-funciona");
  assert.equal(criarSlug("???"), "tutorial");
});

test("aceita somente PDF e nome gerado pelo sistema", async () => {
  process.env.UPLOADS_DIR = await mkdtemp(path.join(os.tmpdir(), "pdf-"));
  const nome = await salvarPdf(Buffer.from("%PDF-1.4 teste"));
  assert.equal((await lerPdf(nome)).toString(), "%PDF-1.4 teste");
  await apagarPdf(nome);
  await assert.rejects(async () => lerPdf(nome));
  await assert.rejects(salvarPdf(Buffer.from("<html>")), /não é um PDF/);
  await assert.rejects(salvarPdf(Buffer.alloc(21 * 1024 * 1024)), /20 MB/);
  await assert.rejects(async () => lerPdf("../../.env"), /inválido/);
});
