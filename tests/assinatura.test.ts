import assert from "node:assert/strict";
import { test } from "node:test";
import { htmlDaAssinatura, limpar, telefoneDoRamal, textoDaAssinatura, validar } from "../src/modules/assinatura/modelo.ts";

const dados = {
  nome: "  Maria   da Silva ", cargo: "assistente técnico educacional-I", setor: "NTIC",
  email: "smedrepiritubatic@sme.prefeitura.sp.gov.br", telefone: "11 3397-6890",
};

test("limpa espaços sobrando em todos os campos", () => {
  assert.equal(limpar(dados).nome, "Maria da Silva");
});

test("valida nome, cargo e e-mail obrigatórios", () => {
  assert.deepEqual(validar(limpar(dados)), []);
  const erros = validar({ nome: "", cargo: "", setor: "", email: "sem-arroba", telefone: "" });
  assert.equal(erros.length, 3);
  assert.ok(erros.some((e) => /nome/i.test(e)));
  assert.ok(erros.some((e) => /cargo/i.test(e)));
  assert.ok(erros.some((e) => /e-mail/i.test(e)));
});

test("telefone a partir do ramal de 4 dígitos, com o prefixo do tronco", () => {
  assert.equal(telefoneDoRamal("6890", "3397-6800"), "11 3397-6890");
  assert.equal(telefoneDoRamal("6890, 6891", "3397-6800"), "11 3397-6890");
  assert.equal(telefoneDoRamal("123", "3397-6800"), "");
  assert.equal(telefoneDoRamal("", "3397-6800"), "");
});

test("HTML segue a ordem e o texto do modelo oficial", () => {
  const html = htmlDaAssinatura(limpar(dados), "data:image/png;base64,AAAA");
  const ordem = [
    "Maria da Silva",
    "assistente técnico educacional-I – NTIC",
    "smedrepiritubatic@sme.prefeitura.sp.gov.br",
    "Tel.: 11 3397-6890",
    "Diretoria Regional de Educação Pirituba | Jaraguá – DRE PJ",
    "Rua Aurélia, 996, Vila Romana",
    "05046 000 | São Paulo | SP",
    "https://educacao.sme.prefeitura.sp.gov.br",
  ];
  let posicao = -1;
  for (const trecho of ordem) {
    const achou = html.indexOf(trecho, posicao + 1);
    assert.ok(achou > posicao, `fora de ordem ou ausente: ${trecho}`);
    posicao = achou;
  }
  assert.match(html, /font-family:'Arial Black'[^"]*;font-size:14pt/);
  assert.match(html, /font-size:7pt/);
  assert.match(html, /src="data:image\/png;base64,AAAA"/);
  assert.match(html, /href="mailto:smedrepiritubatic@sme\.prefeitura\.sp\.gov\.br"/);
  assert.match(html, /href="https:\/\/educacao\.sme\.prefeitura\.sp\.gov\.br"/);
  assert.match(html, /border-left:2px solid #000000/);
});

test("sem setor, a linha do cargo fica sem o traço; sem telefone, a linha some", () => {
  const html = htmlDaAssinatura({ ...limpar(dados), setor: "", telefone: "" }, "x");
  assert.ok(html.includes(">assistente técnico educacional-I<"));
  assert.equal(html.includes("Tel.:"), false);
});

test("o que a pessoa digita não vira HTML", () => {
  const html = htmlDaAssinatura({ ...limpar(dados), nome: `<img src=x onerror=alert(1)>`, email: `a"b@sme.sp.gov.br` }, "x");
  assert.equal(html.includes("<img src=x"), false);
  assert.ok(html.includes("&lt;img src=x onerror=alert(1)&gt;"));
  assert.equal(html.includes(`a"b`), false);
});

test("versão em texto simples traz as mesmas linhas", () => {
  const texto = textoDaAssinatura(limpar(dados));
  assert.equal(texto.split("\n")[0], "Maria da Silva");
  assert.ok(texto.includes("Tel.: 11 3397-6890\nDiretoria Regional"));
});
