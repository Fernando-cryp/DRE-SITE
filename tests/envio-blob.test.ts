import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { adotarPdfEnviado, lerPdf, pdfDoFormulario } from "../src/modules/tutoriais/arquivos.ts";

test("instalação interna (sem Blob): o PDF segue junto com o formulário e vai para o disco", async () => {
  delete process.env.BLOB_READ_WRITE_TOKEN;
  process.env.UPLOADS_DIR = await mkdtemp(path.join(os.tmpdir(), "pdf-"));
  const form = new FormData();
  form.set("pdf", new File([Buffer.from("%PDF-1.4 x")], "guia.pdf", { type: "application/pdf" }));
  const pdf = await pdfDoFormulario(form);
  assert.equal(pdf?.nome, "guia.pdf");
  assert.equal((await lerPdf(pdf!.arquivo)).toString(), "%PDF-1.4 x");
  assert.equal(await pdfDoFormulario(new FormData()), undefined);
});

test("sem Blob, um PDF 'já enviado' pelo navegador é recusado", async () => {
  delete process.env.BLOB_READ_WRITE_TOKEN;
  const form = new FormData();
  form.set("pdfEnviado", "0057b015-67a3-489e-aa6a-7b66adc1f876.pdf");
  await assert.rejects(pdfDoFormulario(form), /formulário/);
  await assert.rejects(adotarPdfEnviado("../../.env"), /formulário/);
});
