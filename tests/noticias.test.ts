import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { apagarImagem, lerImagem, salvarImagem } from "../src/modules/noticias/arquivos.ts";
import { resumo } from "../src/modules/noticias/servico.ts";

test("resumo corta sem partir palavra", () => {
  assert.equal(resumo("curto"), "curto");
  assert.equal(resumo("uma frase bem comprida", 12), "uma frase…");
});

test("aceita somente imagens verdadeiras", async () => {
  process.env.UPLOADS_DIR = await mkdtemp(path.join(os.tmpdir(), "img-"));
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
  const nome = await salvarImagem(png);
  assert.equal((await lerImagem(nome)).tipo, "image/png");
  await apagarImagem(nome);
  await assert.rejects(salvarImagem(Buffer.from("<svg onload=alert(1)>")), /JPG, PNG/);
  await assert.rejects(salvarImagem(Buffer.alloc(6 * 1024 * 1024)), /5 MB/);
  await assert.rejects(lerImagem("../../.env"), /inválido/);
});
