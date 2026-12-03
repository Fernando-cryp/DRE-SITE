import assert from "node:assert/strict";
import { test } from "node:test";
import { enderecosPublicos as enderecosDeNoticias, listar as listarNoticias } from "../src/modules/noticias/servico.ts";
import { contagem as contagemDeTutoriais, enderecosPublicos as enderecosDeTutoriais, listarAssuntos } from "../src/modules/tutoriais/servico.ts";

/** Banco falso: guarda o SQL recebido e devolve as linhas informadas. */
function bancoFalso(linhas: Record<string, unknown>[] = []) {
  const sqls: string[] = [];
  const q = async (sql: string) => { sqls.push(sql); return linhas; };
  return { q, sqls };
}

test("lista de notícias sem texto não lê a coluna texto do banco", async () => {
  const { q, sqls } = bancoFalso();
  await listarNoticias(q, { rascunhos: true, semTexto: true });
  assert.equal(/\bn\.texto\b/.test(sqls[0]!.split("FROM")[0]!), false);
  await listarNoticias(q, { rascunhos: true });
  assert.equal(/\bn\.texto\b/.test(sqls[1]!.split("FROM")[0]!), true);
});

test("data de atualização das notícias em UTC (com Z), para metadados e dados estruturados", async () => {
  const { q, sqls } = bancoFalso();
  await listarNoticias(q, {});
  assert.ok(sqls[0]!.includes(`to_char(n.atualizado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS atualizado_em`));
});

test("sitemap: notícias e tutoriais sem ler os textos", async () => {
  const { q, sqls } = bancoFalso([{ slug: "aviso", atualizado_em: "2026-12-03T15:00:00Z" }]);
  assert.deepEqual(await enderecosDeNoticias(q), [{ slug: "aviso", atualizadoEm: "2026-12-03T15:00:00Z" }]);
  assert.deepEqual(await enderecosDeTutoriais(q), [{ slug: "aviso", atualizadoEm: "2026-12-03T15:00:00Z" }]);
  for (const sql of sqls) assert.equal(/texto|conteudo/.test(sql), false);
});

test("contagem de tutoriais publicados e rascunhos", async () => {
  const { q } = bancoFalso([{ publicados: "3", rascunhos: "1" }]);
  assert.deepEqual(await contagemDeTutoriais(q), { publicados: 3, rascunhos: 1 });
});

test("assuntos com tutoriais publicados: só os que levam a uma lista não vazia", async () => {
  const { q, sqls } = bancoFalso([{ id: "5", nome: "Sistemas da SME" }]);
  assert.deepEqual(await listarAssuntos(q, { comPublicados: true }), [{ id: 5, nome: "Sistemas da SME" }]);
  assert.match(sqls[0]!, /EXISTS[\s\S]*t\.publicado/);
  await listarAssuntos(q);
  assert.equal(/publicado/.test(sqls[1]!), false, "sem a opção, todos os assuntos (telas de gestão)");
});
