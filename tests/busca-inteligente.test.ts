import assert from "node:assert/strict";
import { test } from "node:test";
import { distancia, montarVocabulario, normalizar, procurar, sugerirCorrecao, termosDe, type Campo } from "../src/lib/busca.ts";

type Item = { nome: string; categoria: string; descricao: string };
const itens: Item[] = [
  { nome: "Acesso ao SEI", categoria: "SEI", descricao: "Entrada do Sistema Eletrônico de Informações." },
  { nome: "SEI: manual do usuário (RH)", categoria: "SEI", descricao: "Manual do SEI para recursos humanos." },
  { nome: "Redefinir a senha do Wi-Fi e da assinatura do SEI", categoria: "Portal de Suporte", descricao: "Senha do Wi-Fi." },
  { nome: "Como abrir ticket", categoria: "Sistemas da SME", descricao: "Abertura de chamado." },
  { nome: "Atribuição de aulas pela escola", categoria: "EOL: servidores e atribuição", descricao: "" },
  { nome: "Sistema Presença: guia rápido 4", categoria: "Sistema Presença", descricao: "Registro de frequência." },
  { nome: "Redefinir a senha do e-mail @edu", categoria: "Portal de Suporte", descricao: "" },
  { nome: "Impressoras", categoria: "Assuntos", descricao: "" },
  { nome: "Seis passos para o Censo", categoria: "Censo Escolar", descricao: "" },
];
const campos = (i: Item): Campo[] => [
  { texto: i.nome, peso: 3, aproximado: true },
  { texto: i.categoria, peso: 2, aproximado: true },
  { texto: i.descricao, peso: 1 },
];
const nomes = (busca: string) => procurar(itens, campos, busca).map((r) => r.item.nome);

test("busca: normaliza acentos, maiúsculas e hífen; ignora palavras vazias", () => {
  assert.equal(normalizar("Atribuição E-mail Wi-Fi"), "atribuicao email wifi");
  assert.deepEqual(termosDe("manual do SEI para o RH"), ["manual", "sei", "rh"]);
  assert.deepEqual(termosDe("de"), ["de"], "só palavras vazias: usa todas");
});

test("busca: 'sei' traz tudo do SEI, com o nome em primeiro", () => {
  const r = nomes("sei");
  assert.deepEqual(r.slice(0, 2).sort(), ["Acesso ao SEI", "SEI: manual do usuário (RH)"]);
  assert.ok(r.includes("Redefinir a senha do Wi-Fi e da assinatura do SEI"));
  assert.ok(!r.includes("Como abrir ticket"));
});

test("busca: tolera erros de digitação", () => {
  assert.equal(nomes("tiket")[0], "Como abrir ticket");
  assert.equal(nomes("inpresoras")[0], "Impressoras");
  assert.equal(nomes("presensa")[0], "Sistema Presença: guia rápido 4");
  assert.equal(nomes("atribuisao")[0], "Atribuição de aulas pela escola");
  assert.equal(nomes("sesnha email")[0], "Redefinir a senha do e-mail @edu", "letras trocadas e hífen");
  assert.equal(nomes("atrib")[0], "Atribuição de aulas pela escola", "começo de palavra");
});

test("busca: palavras curtas e números não viram outra coisa", () => {
  assert.ok(!nomes("sed").length, "'sed' não acha 'sei'");
  assert.deepEqual(nomes("guia 4"), ["Sistema Presença: guia rápido 4"]);
  assert.ok(!nomes("guia 5").length, "número só exato");
  assert.ok(!nomes("xyzw").length);
  assert.ok(!nomes("").length);
});

test("busca: todas as palavras precisam aparecer", () => {
  assert.deepEqual(nomes("senha edu"), ["Redefinir a senha do e-mail @edu"]);
});

test("busca: distância com troca de letras vizinhas e limite", () => {
  assert.equal(distancia("sie", "sei"), 1);
  assert.equal(distancia("ticket", "tiket"), 1);
  assert.equal(distancia("abcdef", "zzzzzz", 2), 3, "para cedo além do limite");
});

test("busca: 'Você quis dizer' corrige pelo vocabulário do site, na grafia original", () => {
  const vocabulario = montarVocabulario(itens.flatMap((i) => [i.nome, i.categoria]));
  assert.equal(sugerirCorrecao("seii", vocabulario), "SEI");
  assert.equal(sugerirCorrecao("presensa", vocabulario), "Presença");
  assert.equal(sugerirCorrecao("acesso sie", vocabulario), "Acesso SEI");
  assert.equal(sugerirCorrecao("sei", vocabulario), null, "já existe");
  assert.equal(sugerirCorrecao("atrib", vocabulario), null, "começo de palavra existente");
  assert.equal(sugerirCorrecao("qwerty", vocabulario), null, "nada parecido");
});

test("busca: termo no nome e na categoria fica à frente de termo só no nome", () => {
  const r = nomes("sei");
  assert.ok(r.indexOf("Acesso ao SEI") < r.indexOf("Redefinir a senha do Wi-Fi e da assinatura do SEI"));
});
