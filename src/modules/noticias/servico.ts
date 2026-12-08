import { dataValida } from "../auditorio/calendario.ts";
import { criarSlug } from "../tutoriais/servico.ts";
import { ErroDeUso, sim, type Consulta, type Usuario } from "../usuarios/servico.ts";

export type Noticia = {
  id: number; slug: string; titulo: string; categoriaId: number; categoria: string; texto: string;
  capa: string | null; data: string; publicado: boolean;
  /** Publicada e com a data já alcançada: é o que o público vê. */
  visivel: boolean;
  atualizadoEm: string;
};
export type Situacao = "publicada" | "agendada" | "rascunho";
export const situacao = (n: Pick<Noticia, "publicado" | "visivel">): Situacao =>
  n.visivel ? "publicada" : n.publicado ? "agendada" : "rascunho";
export const POR_PAGINA = 12;
export type Dados = { titulo: string; categoriaId: number; texto: string; data: string; publicado: boolean };

export const podePublicar = (u: Usuario | null) => Boolean(u && (u.administrador || u.editorNoticias));
/** Visível: publicada e com data que já chegou, no horário de São Paulo. */
const VISIVEL = "(n.publicado AND n.publicada_em <= (now() AT TIME ZONE 'America/Sao_Paulo')::date)";

const selecao = (texto = "n.texto") => `SELECT n.id, n.slug, n.titulo, n.categoria_id, c.nome AS categoria, ${texto} AS texto, n.capa,
  to_char(n.publicada_em, 'YYYY-MM-DD') AS data, n.publicado, ${VISIVEL} AS visivel,
  to_char(n.atualizado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS atualizado_em
  FROM noticias n JOIN categorias c ON c.id = n.categoria_id`;
const SELECAO = selecao();

function ler(l: Record<string, any>): Noticia {
  return {
    id: Number(l.id), slug: l.slug, titulo: l.titulo, categoriaId: Number(l.categoria_id), categoria: l.categoria,
    texto: l.texto, capa: l.capa || null, data: l.data, publicado: sim(l.publicado), visivel: sim(l.visivel),
    atualizadoEm: l.atualizado_em,
  };
}

type Filtro = { categoriaId?: number; busca?: string; rascunhos?: boolean };

/** Monta o WHERE com valores parametrizados. A busca exige todas as palavras, sem diferenciar acentos. */
function condicoes(filtro: Filtro, valores: unknown[]) {
  const partes: string[] = [];
  if (!filtro.rascunhos) partes.push(VISIVEL);
  if (filtro.categoriaId) partes.push(`n.categoria_id = $${valores.push(filtro.categoriaId)}`);
  for (const palavra of (filtro.busca ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 8)) {
    const n = valores.push(`%${palavra.slice(0, 60).replace(/[\\%_]/g, "\\$&")}%`);
    partes.push(`unaccent(n.titulo || ' ' || n.texto || ' ' || c.nome) ILIKE unaccent($${n})`);
  }
  return partes.length ? ` WHERE ${partes.join(" AND ")}` : "";
}

/** Uma página da lista pública, com o total para a paginação. */
export async function pagina(q: Consulta, filtro: Filtro & { pagina?: number; porPagina?: number } = {}) {
  const porPagina = filtro.porPagina ?? POR_PAGINA;
  const atual = Math.max(1, Math.min(Math.floor(filtro.pagina ?? 1) || 1, 10000));
  const valores: unknown[] = [];
  const onde = condicoes(filtro, valores);
  const [linhas, [total]] = await Promise.all([
    q(`${SELECAO}${onde} ORDER BY n.publicada_em DESC, n.id DESC LIMIT ${porPagina} OFFSET ${(atual - 1) * porPagina}`, valores),
    q(`SELECT count(*) AS n FROM noticias n JOIN categorias c ON c.id = n.categoria_id${onde}`, valores),
  ]);
  const quantidade = Number(total?.n ?? 0);
  return { itens: linhas.map(ler), total: quantidade, pagina: atual, paginas: Math.max(1, Math.ceil(quantidade / porPagina)) };
}

/** Outras notícias visíveis da mesma categoria. */
export async function relacionadas(q: Consulta, noticia: Pick<Noticia, "id" | "categoriaId">, limite = 3) {
  const linhas = await q(
    `${SELECAO} WHERE ${VISIVEL} AND n.categoria_id = $1 AND n.id <> $2 ORDER BY n.publicada_em DESC, n.id DESC LIMIT $3`,
    [noticia.categoriaId, noticia.id, limite],
  );
  return linhas.map(ler);
}

/** Números para o painel de gestão. */
export async function contagem(q: Consulta) {
  const [l] = await q(
    `SELECT count(*) FILTER (WHERE ${VISIVEL}) AS publicadas,
            count(*) FILTER (WHERE n.publicado AND NOT ${VISIVEL}) AS agendadas,
            count(*) FILTER (WHERE NOT n.publicado) AS rascunhos
     FROM noticias n`,
  );
  return { publicadas: Number(l?.publicadas ?? 0), agendadas: Number(l?.agendadas ?? 0), rascunhos: Number(l?.rascunhos ?? 0) };
}

export function resumo(texto: string, limite = 160) {
  const limpo = texto.replace(/\s+/g, " ").trim();
  return limpo.length <= limite ? limpo : `${limpo.slice(0, limite).replace(/\s+\S*$/, "")}…`;
}

export async function listarCategorias(q: Consulta) {
  return (await q("SELECT id, nome FROM categorias ORDER BY nome")).map((l) => ({ id: Number(l.id), nome: String(l.nome) }));
}

export async function criarCategoria(q: Consulta, nome: string) {
  const limpo = nome.trim().slice(0, 60);
  if (!limpo) throw new ErroDeUso("Informe o nome da categoria.");
  const [l] = await q("INSERT INTO categorias (nome) VALUES ($1) ON CONFLICT (nome) DO NOTHING RETURNING id", [limpo]);
  if (!l) throw new ErroDeUso("Essa categoria já existe.");
}

export async function excluirCategoria(q: Consulta, id: number) {
  const [l] = await q(
    "DELETE FROM categorias c WHERE c.id = $1 AND NOT EXISTS (SELECT 1 FROM noticias n WHERE n.categoria_id = c.id) RETURNING id",
    [id],
  );
  if (!l) throw new ErroDeUso("Só é possível excluir uma categoria sem notícias.");
}

/**
 * Lista de notícias. Com semTexto, o texto (até 50 mil caracteres cada) não é lido do banco
 * e vem vazio: serve para telas que mostram só título, categoria, data e situação.
 */
export async function listar(q: Consulta, filtro: Filtro & { limite?: number; semTexto?: boolean } = {}) {
  const valores: unknown[] = [];
  const onde = condicoes(filtro, valores);
  const limite = valores.push(filtro.limite ?? 100);
  const colunas = filtro.semTexto ? selecao("''") : SELECAO;
  return (await q(`${colunas}${onde} ORDER BY n.publicada_em DESC, n.id DESC LIMIT $${limite}`, valores)).map(ler);
}

/** Endereço e data de atualização (UTC) das notícias visíveis, para o sitemap. Não lê o texto. */
export async function enderecosPublicos(q: Consulta, limite = 5000) {
  const linhas = await q(
    `SELECT n.slug, to_char(n.atualizado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS atualizado_em
     FROM noticias n WHERE ${VISIVEL} ORDER BY n.publicada_em DESC, n.id DESC LIMIT $1`,
    [limite],
  );
  return linhas.map((l) => ({ slug: String(l.slug), atualizadoEm: String(l.atualizado_em) }));
}

export async function porSlug(q: Consulta, slug: string, rascunhos: boolean) {
  const [l] = await q(`${SELECAO} WHERE n.slug = $1 AND (${VISIVEL} OR $2::boolean)`, [slug, rascunhos]);
  return l ? ler(l) : null;
}

export async function porId(q: Consulta, id: number) {
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return null;
  const [l] = await q(`${SELECAO} WHERE n.id = $1`, [id]);
  return l ? ler(l) : null;
}

export async function validar(q: Consulta, d: Dados) {
  const titulo = d.titulo.trim();
  const texto = d.texto.replace(/\r\n/g, "\n").trim();
  if (!titulo || titulo.length > 150) throw new ErroDeUso("Informe um título com até 150 caracteres.");
  if (!texto || texto.length > 50000) throw new ErroDeUso("Escreva o texto da notícia (até 50 mil caracteres).");
  if (!dataValida(d.data)) throw new ErroDeUso("Informe a data de publicação.");
  const [categoria] = await q("SELECT id FROM categorias WHERE id = $1", [Number.isInteger(d.categoriaId) ? d.categoriaId : 0]);
  if (!categoria) throw new ErroDeUso("Escolha uma categoria.");
  return { ...d, titulo, texto };
}

export async function criar(q: Consulta, usuarioId: number, dados: Dados, capa?: string) {
  const d = await validar(q, dados);
  const base = criarSlug(d.titulo);
  for (let n = 1; n < 100; n++) {
    const [l] = await q(
      `INSERT INTO noticias (slug, titulo, categoria_id, texto, publicada_em, publicado, atualizado_por, capa)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NULLIF($8, '')) ON CONFLICT (slug) DO NOTHING RETURNING id`,
      [n === 1 ? base : `${base}-${n}`, d.titulo, d.categoriaId, d.texto, d.data, d.publicado, usuarioId, capa ?? ""],
    );
    if (l) return Number(l.id);
  }
  throw new ErroDeUso("Já existem muitas notícias com esse título.");
}

/** Devolve a capa que deixou de ser usada, para ser apagada do disco. */
export async function atualizar(
  q: Consulta, usuarioId: number, id: number, dados: Dados, mudanca: { capa?: string; remover?: boolean },
) {
  const d = await validar(q, dados);
  const anterior = await porId(q, id);
  if (!anterior) throw new ErroDeUso("Notícia não encontrada.");
  const troca = Boolean(mudanca.capa || mudanca.remover);
  await q(
    `UPDATE noticias SET titulo = $2, categoria_id = $3, texto = $4, publicada_em = $5, publicado = $6,
     atualizado_por = $7, capa = NULLIF($8, ''), atualizado_em = now() WHERE id = $1`,
    [id, d.titulo, d.categoriaId, d.texto, d.data, d.publicado, usuarioId, troca ? (mudanca.capa ?? "") : (anterior.capa ?? "")],
  );
  return troca ? anterior.capa : null;
}

export async function excluir(q: Consulta, id: number) {
  const anterior = await porId(q, id);
  if (!anterior) return null;
  await q("DELETE FROM noticias WHERE id = $1", [id]);
  return anterior.capa;
}

/** Troca só a categoria, sem mexer no texto, na data nem na capa (usada direto na lista da gestão). */
export async function trocarCategoria(q: Consulta, usuarioId: number, id: number, categoriaId: number) {
  if (!Number.isInteger(id) || id < 1) throw new ErroDeUso("Notícia inválida.");
  const [categoria] = await q("SELECT nome FROM categorias WHERE id = $1", [Number.isInteger(categoriaId) ? categoriaId : 0]);
  if (!categoria) throw new ErroDeUso("Escolha uma categoria.");
  const [l] = await q(
    "UPDATE noticias SET categoria_id = $2, atualizado_por = $3, atualizado_em = now() WHERE id = $1 RETURNING id",
    [id, categoriaId, usuarioId],
  );
  if (!l) throw new ErroDeUso("Notícia não encontrada.");
  return String(categoria.nome);
}
