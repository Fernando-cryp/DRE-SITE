import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { HojeNaDre, situacaoDoAuditorio } from "../src/components/HojeNaDre.tsx";
import { blocoDaData, LinhaNoticia } from "../src/components/Noticia.tsx";
import type { Noticia } from "../src/modules/noticias/servico.ts";

const noticia: Noticia = {
  id: 7, slug: "aviso-de-teste", titulo: "Aviso de teste", categoriaId: 2, categoria: "Comunicados",
  texto: "Primeiro parágrafo do aviso.", capa: null, data: "2026-12-03", publicado: true, visivel: true,
  atualizadoEm: "2026-12-03T12:00:00Z",
};

test("data em coluna: dia com dois dígitos e mês abreviado sem ponto", () => {
  assert.deepEqual(blocoDaData("2026-12-03"), { dia: "03", mes: "dez" });
  assert.deepEqual(blocoDaData("2026-05-19"), { dia: "19", mes: "mai" });
});

test("situação do auditório na faixa Hoje: livre ou quantas reservas confirmadas", () => {
  // 2026-12-03 é quinta-feira; 2026-12-05, sábado.
  assert.equal(situacaoDoAuditorio(0, "2026-12-03"), "Livre das 7h às 18h");
  assert.equal(situacaoDoAuditorio(1, "2026-12-03"), "1 reserva confirmada");
  assert.equal(situacaoDoAuditorio(3, "2026-12-03"), "3 reservas confirmadas");
  assert.equal(situacaoDoAuditorio(0, "2026-12-05"), "Fechado (fim de semana)");
});

test("faixa Hoje na DRE: data por extenso, auditório, última notícia e telefone", () => {
  const html = renderToStaticMarkup(<HojeNaDre dia="2026-12-03" reservasHoje={0} ultima={noticia} telefone="3397-6800" />);
  assert.match(html, /Quinta-feira, 3 de dezembro/);
  assert.match(html, /<time dateTime="2026-12-03"/);
  assert.match(html, /href="\/auditorio"[^>]*>Livre das 7h às 18h</);
  assert.match(html, /href="\/noticias\/aviso-de-teste"[^>]*>Aviso de teste</);
  assert.match(html, /3397-6800/);
});

test("faixa Hoje na DRE: sem dado (banco fora, nenhuma notícia, telefone vazio), o item não aparece", () => {
  const html = renderToStaticMarkup(<HojeNaDre dia="2026-12-03" reservasHoje={undefined} ultima={undefined} telefone="" />);
  assert.match(html, /Quinta-feira, 3 de dezembro/);
  assert.equal(html.includes("Auditório"), false);
  assert.equal(html.includes("Última notícia"), false);
  assert.equal(html.includes("Telefone geral"), false);
});

test("linha de notícia: data em coluna com <time>, categoria, título e resumo; sem capa, sem imagem", () => {
  const html = renderToStaticMarkup(<LinhaNoticia noticia={noticia} />);
  assert.match(html, /<time dateTime="2026-12-03"[^>]*>.*03.*dez.*<\/time>/);
  assert.match(html, /href="\/noticias\?categoria=2"[^>]*>Comunicados</);
  assert.match(html, /href="\/noticias\/aviso-de-teste"[^>]*>Aviso de teste</);
  assert.match(html, /Primeiro parágrafo do aviso\./);
  assert.equal(html.includes("<img"), false);
});
