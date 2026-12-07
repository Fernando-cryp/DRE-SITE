import assert from "node:assert/strict";
import { test } from "node:test";
import { enderecoValido, porCategoria, salvar, tipoDeArquivo, validar } from "../src/modules/manuais/servico.ts";
import { ehDoGabinete, gereAuditorio } from "../src/modules/usuarios/servico.ts";

test("setor Gabinete gere o auditório; administradores (TIC) continuam com acesso", () => {
  for (const setor of ["Gabinete", "GABINETE", " gabinete do Diretor ", "Gabinete - DRE"]) assert.equal(ehDoGabinete(setor), true, setor);
  for (const setor of ["TIC", "Assessoria de Gabinete", "Gabinetes", "Supervisão"]) assert.equal(ehDoGabinete(setor), false, setor);
  assert.equal(gereAuditorio({ administrador: true, setor: "TIC" }), true);
  assert.equal(gereAuditorio({ administrador: false, setor: "Gabinete" }), true);
  assert.equal(gereAuditorio({ administrador: false, setor: "Expediente" }), false);
  assert.equal(gereAuditorio(null), false);
});

test("manuais: só aceita links http(s) completos", () => {
  assert.equal(enderecoValido("exemplo.sp.gov.br/entrar"), "https://exemplo.sp.gov.br/entrar");
  assert.equal(enderecoValido("https://exemplo.sp.gov.br"), "https://exemplo.sp.gov.br/");
  for (const ruim of ["javascript:alert(1)", "data:text/html,x", "", "localhost", "https://a:b@exemplo.com", "ftp://exemplo.com"])
    assert.equal(enderecoValido(ruim), null, ruim);
});

test("manuais: valida e padroniza antes de gravar", async () => {
  const base = { nome: "  EOL  ", descricao: " Escola  On-Line ", endereco: "https://exemplo.sp.gov.br", email: "" };
  assert.deepEqual(validar(base), { nome: "EOL", categoria: "", descricao: "Escola On-Line", endereco: "https://exemplo.sp.gov.br/", email: "" });
  assert.equal(validar({ ...base, email: " Caixa@Exemplo.SP.gov.br " }).email, "caixa@exemplo.sp.gov.br");
  assert.throws(() => validar({ ...base, nome: " " }), /nome/);
  assert.throws(() => validar({ ...base, endereco: "javascript:alert(1)" }), /link/);
  assert.throws(() => validar({ ...base, email: "sem-arroba" }), /e-mail/);

  const gravados: unknown[][] = [];
  const q = async (sql: string, v: unknown[] = []) => { if (sql.startsWith("INSERT")) gravados.push(v); return []; };
  await salvar(q, base);
  assert.deepEqual(gravados, [["EOL", "Escola On-Line", "https://exemplo.sp.gov.br/", "", "", "", ""]]);
  const repetido = async (sql: string) => (sql.startsWith("SELECT") ? [{ id: 9 }] : []);
  await assert.rejects(salvar(repetido, base), /já está na lista/);
});

test("manuais: PDF explicativo opcional; sem link, o PDF é obrigatório", async () => {
  const semLink = { nome: "SED", descricao: "", endereco: "", email: "" };
  assert.throws(() => validar(semLink), /link de acesso ou envie um PDF/);
  assert.equal(validar(semLink, true).endereco, "");

  const pdf = { arquivo: "11111111-1111-1111-1111-111111111111.pdf", nome: "guia.pdf" };
  const gravados: unknown[][] = [];
  const vazio = async (sql: string, v: unknown[] = []) => { if (sql.startsWith("INSERT")) gravados.push(v); return []; };
  assert.equal(await salvar(vazio, semLink, { pdf }), null);
  assert.deepEqual(gravados, [["SED", "", "", "", pdf.arquivo, "guia.pdf", ""]]);

  // Edição: trocar ou remover o PDF devolve o arquivo antigo para ser apagado do disco.
  const antigo = "22222222-2222-2222-2222-222222222222.pdf";
  const existente = { id: 3, nome: "SED", descricao: "", endereco: "https://exemplo.sp.gov.br/", email: "", pdf_arquivo: antigo, pdf_nome: "velho.pdf" };
  const atualizados: unknown[][] = [];
  const q = async (sql: string, v: unknown[] = []) => {
    if (sql.includes("FROM manuais WHERE id = $1")) return [existente];
    if (sql.startsWith("UPDATE")) atualizados.push(v);
    return [];
  };
  const dados = { id: 3, nome: "SED", descricao: "", endereco: "https://exemplo.sp.gov.br", email: "" };
  assert.equal(await salvar(q, dados), null);
  assert.equal(atualizados.at(-1)![5], antigo, "sem mudança, mantém o PDF");
  assert.equal(await salvar(q, dados, { pdf }), antigo);
  assert.equal(atualizados.at(-1)![5], pdf.arquivo);
  assert.equal(await salvar(q, dados, { remover: true }), antigo);
  assert.equal(atualizados.at(-1)![5], "");
  // Sem link, não dá para remover o único PDF.
  await assert.rejects(salvar(q, { ...dados, endereco: "" }, { remover: true }), /link de acesso ou envie um PDF/);
});

test("manuais: categoria opcional, padronizada e limitada", () => {
  const base = { nome: "SEI", descricao: "", endereco: "https://sei.prefeitura.sp.gov.br", email: "" };
  assert.equal(validar(base).categoria, "", "sem categoria continua valendo");
  assert.equal(validar({ ...base, categoria: "  EOL:   alunos e turmas " }).categoria, "EOL: alunos e turmas");
  assert.throws(() => validar({ ...base, categoria: "x".repeat(41) }), /categoria/);
});

test("manuais: agrupa por categoria na ordem da lista; sem categoria vai para Outras ferramentas", () => {
  const m = (id: number, categoria: string) => ({ id, nome: `M${id}`, categoria, descricao: "", endereco: "", email: "", pdfArquivo: null, pdfNome: null });
  const grupos = porCategoria([m(1, ""), m(2, "EOL"), m(3, "EOL"), m(4, "SEI")]);
  assert.deepEqual(grupos.map((g) => [g.categoria, g.itens.map((i) => i.id)]), [["Outras ferramentas", [1]], ["EOL", [2, 3]], ["SEI", [4]]]);
});

test("manuais: link direto para arquivo do Office vira botão de baixar", () => {
  assert.equal(tipoDeArquivo("https://exemplo.com.br/a/Tutorial.pptx"), "PPTX");
  assert.equal(tipoDeArquivo("https://exemplo.com.br/planilha.XLSM"), "XLSM");
  assert.equal(tipoDeArquivo("https://sei.prefeitura.sp.gov.br/"), null);
  assert.equal(tipoDeArquivo("não é link"), null);
});
