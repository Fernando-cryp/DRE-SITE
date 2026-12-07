import { ErroDeUso, sim, type Consulta, type Usuario } from "../usuarios/servico.ts";
import { idDoYoutube } from "./video.ts";

export type Tutorial = {
  id: number; slug: string; titulo: string; assuntoId: number; assunto: string; conteudo: string;
  pdfArquivo: string | null; pdfNome: string | null; publicado: boolean; videoId: string | null;
};
export type Dados = { titulo: string; assuntoId: number; conteudo: string; publicado: boolean; video?: string };
export type Pdf = { arquivo: string; nome: string };

export const podeEditar = (u: Usuario | null) => Boolean(u && (u.administrador || u.editorTic));

const SELECAO = `SELECT t.id, t.slug, t.titulo, t.assunto_id, a.nome AS assunto, t.conteudo, t.pdf_arquivo, t.pdf_nome, t.publicado, t.video_id
  FROM tutoriais t JOIN assuntos a ON a.id = t.assunto_id`;

function ler(l: Record<string, any>): Tutorial {
  return {
    id: Number(l.id), slug: l.slug, titulo: l.titulo, assuntoId: Number(l.assunto_id), assunto: l.assunto,
    conteudo: l.conteudo, pdfArquivo: l.pdf_arquivo || null, pdfNome: l.pdf_nome || null, publicado: sim(l.publicado), videoId: l.video_id || null,
  };
}

export function criarSlug(titulo: string) {
  return titulo.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "tutorial";
}

/** Com comPublicados, só os assuntos que têm tutorial publicado (para não levar o público a uma lista vazia). */
export async function listarAssuntos(q: Consulta, opcoes: { comPublicados?: boolean } = {}) {
  const onde = opcoes.comPublicados ? " WHERE EXISTS (SELECT 1 FROM tutoriais t WHERE t.assunto_id = a.id AND t.publicado)" : "";
  const linhas = await q(`SELECT a.id, a.nome FROM assuntos a${onde} ORDER BY a.nome`);
  return linhas.map((l) => ({ id: Number(l.id), nome: String(l.nome) }));
}

/** Assuntos com quantos tutoriais publicados cada um tem (para os cartões do Início). */
export async function assuntosComContagem(q: Consulta) {
  const linhas = await q(
    `SELECT a.id, a.nome, count(t.id) FILTER (WHERE t.publicado) AS tutoriais
     FROM assuntos a LEFT JOIN tutoriais t ON t.assunto_id = a.id GROUP BY a.id, a.nome ORDER BY a.nome`,
  );
  return linhas.map((l) => ({ id: Number(l.id), nome: String(l.nome), tutoriais: Number(l.tutoriais) }));
}

export async function criarAssunto(q: Consulta, nome: string) {
  const limpo = nome.trim().slice(0, 60);
  if (!limpo) throw new ErroDeUso("Informe o nome do assunto.");
  const [linha] = await q("INSERT INTO assuntos (nome) VALUES ($1) ON CONFLICT (nome) DO NOTHING RETURNING id", [limpo]);
  if (!linha) throw new ErroDeUso("Esse assunto já existe.");
}

export async function excluirAssunto(q: Consulta, id: number) {
  const [linha] = await q(
    "DELETE FROM assuntos a WHERE a.id = $1 AND NOT EXISTS (SELECT 1 FROM tutoriais t WHERE t.assunto_id = a.id) RETURNING id",
    [id],
  );
  if (!linha) throw new ErroDeUso("Só é possível excluir um assunto sem tutoriais.");
}

/** Busca todas as palavras, sem diferenciar maiúsculas e acentos. */
export async function listar(q: Consulta, filtro: { busca?: string; assuntoId?: number; rascunhos?: boolean } = {}) {
  const valores: unknown[] = [];
  const condicoes: string[] = [];
  if (!filtro.rascunhos) condicoes.push("t.publicado");
  if (filtro.assuntoId) condicoes.push(`t.assunto_id = $${valores.push(filtro.assuntoId)}`);
  for (const palavra of (filtro.busca ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 8)) {
    const n = valores.push(`%${palavra.replace(/[\\%_]/g, "\\$&")}%`);
    condicoes.push(`unaccent(t.titulo || ' ' || t.conteudo || ' ' || a.nome) ILIKE unaccent($${n})`);
  }
  const onde = condicoes.length ? ` WHERE ${condicoes.join(" AND ")}` : "";
  return (await q(`${SELECAO}${onde} ORDER BY a.nome, t.titulo`, valores)).map(ler);
}

/** Quantos tutoriais estão publicados e quantos são rascunho, sem ler os textos. */
export async function contagem(q: Consulta) {
  const [l] = await q("SELECT count(*) FILTER (WHERE publicado) AS publicados, count(*) FILTER (WHERE NOT publicado) AS rascunhos FROM tutoriais");
  return { publicados: Number(l?.publicados ?? 0), rascunhos: Number(l?.rascunhos ?? 0) };
}

/** Endereço e data de atualização (UTC) dos tutoriais publicados, para o sitemap. Não lê o texto. */
export async function enderecosPublicos(q: Consulta) {
  const linhas = await q(
    `SELECT slug, to_char(atualizado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS atualizado_em
     FROM tutoriais WHERE publicado ORDER BY slug`,
  );
  return linhas.map((l) => ({ slug: String(l.slug), atualizadoEm: String(l.atualizado_em) }));
}

export async function porSlug(q: Consulta, slug: string, rascunhos: boolean) {
  const [l] = await q(`${SELECAO} WHERE t.slug = $1 AND (t.publicado OR $2::boolean)`, [slug, rascunhos]);
  return l ? ler(l) : null;
}

export async function porId(q: Consulta, id: number) {
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return null;
  const [l] = await q(`${SELECAO} WHERE t.id = $1`, [id]);
  return l ? ler(l) : null;
}

export async function validar(q: Consulta, d: Dados) {
  const titulo = d.titulo.trim();
  const conteudo = d.conteudo.replace(/\r\n/g, "\n").trim();
  if (!titulo || titulo.length > 150) throw new ErroDeUso("Informe um título com até 150 caracteres.");
  if (conteudo.length > 50000) throw new ErroDeUso("O texto está longo demais.");
  const [assunto] = await q("SELECT id FROM assuntos WHERE id = $1", [Number.isInteger(d.assuntoId) ? d.assuntoId : 0]);
  if (!assunto) throw new ErroDeUso("Escolha um assunto.");
  const video = (d.video ?? "").trim();
  const videoId = video ? idDoYoutube(video) : null;
  if (video && !videoId) throw new ErroDeUso("O link do vídeo não é um endereço válido do YouTube.");
  return { ...d, titulo, conteudo, videoId };
}

export async function criar(q: Consulta, usuarioId: number, dados: Dados, pdf?: Pdf) {
  const d = await validar(q, dados);
  const base = criarSlug(d.titulo);
  for (let n = 1; n < 100; n++) {
    const [l] = await q(
      `INSERT INTO tutoriais (slug, titulo, assunto_id, conteudo, publicado, atualizado_por, pdf_arquivo, pdf_nome, video_id)
       VALUES ($1, $2, $3, $4, $5, $6, NULLIF($7, ''), NULLIF($8, ''), NULLIF($9, '')) ON CONFLICT (slug) DO NOTHING RETURNING id`,
      [n === 1 ? base : `${base}-${n}`, d.titulo, d.assuntoId, d.conteudo, d.publicado, usuarioId, pdf?.arquivo ?? "", pdf?.nome ?? "", d.videoId ?? ""],
    );
    if (l) return Number(l.id);
  }
  throw new ErroDeUso("Já existem muitos tutoriais com esse título.");
}

/** Devolve o PDF que deixou de ser usado, para ser apagado do disco. */
export async function atualizar(
  q: Consulta, usuarioId: number, id: number, dados: Dados, mudanca: { pdf?: Pdf; remover?: boolean },
) {
  const d = await validar(q, dados);
  const anterior = await porId(q, id);
  if (!anterior) throw new ErroDeUso("Tutorial não encontrado.");
  const troca = Boolean(mudanca.pdf || mudanca.remover);
  const arquivo = troca ? (mudanca.pdf?.arquivo ?? "") : (anterior.pdfArquivo ?? "");
  const nome = troca ? (mudanca.pdf?.nome ?? "") : (anterior.pdfNome ?? "");
  await q(
    `UPDATE tutoriais SET titulo = $2, assunto_id = $3, conteudo = $4, publicado = $5, atualizado_por = $6,
     pdf_arquivo = NULLIF($7, ''), pdf_nome = NULLIF($8, ''), atualizado_em = now(), video_id = NULLIF($9, '') WHERE id = $1`,
    [id, d.titulo, d.assuntoId, d.conteudo, d.publicado, usuarioId, arquivo, nome, d.videoId ?? ""],
  );
  return troca ? anterior.pdfArquivo : null;
}

export async function excluir(q: Consulta, id: number) {
  const anterior = await porId(q, id);
  if (!anterior) return null;
  await q("DELETE FROM tutoriais WHERE id = $1", [id]);
  return anterior.pdfArquivo;
}
