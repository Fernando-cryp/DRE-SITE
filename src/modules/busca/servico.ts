import { montarVocabulario, procurar, sugerirCorrecao, type Campo } from "../../lib/busca.ts";
import { listar as listarManuais, type Manual } from "../manuais/servico.ts";
import { listar as listarNoticias, pagina as paginaDeNoticias, type Noticia } from "../noticias/servico.ts";
import { listar as listarRamais, type Ramal } from "../ramais/servico.ts";
import { listar as listarTutoriais, listarAssuntos, type Tutorial } from "../tutoriais/servico.ts";
import type { Consulta } from "../usuarios/servico.ts";

/**
 * Campos de cada tipo de item para a busca tolerante a erros (src/lib/busca.ts).
 * Nome e categoria aceitam erros de digitação; textos longos só contam com a palavra certa (ou o começo dela).
 */
export const camposDoManual = (m: Manual): Campo[] => [
  { texto: m.nome, peso: 3, aproximado: true },
  { texto: m.categoria, peso: 2, aproximado: true },
  { texto: m.descricao, peso: 1 },
];
export const camposDoTutorial = (t: Tutorial): Campo[] => [
  { texto: t.titulo, peso: 3, aproximado: true },
  { texto: t.assunto, peso: 2, aproximado: true },
  { texto: t.conteudo, peso: 0.5 },
];
export const camposDoRamal = (r: Ramal): Campo[] => [
  { texto: r.setor, peso: 3, aproximado: true },
  { texto: r.numeros, peso: 2 },
];
const camposDaNoticia = (n: Noticia): Campo[] => [
  { texto: n.titulo, peso: 3, aproximado: true },
  { texto: n.categoria, peso: 1.5, aproximado: true },
];
const camposDoAssunto = (a: { nome: string }): Campo[] => [{ texto: a.nome, peso: 3, aproximado: true }];

export type Tipo = "assunto" | "manual" | "tutorial" | "noticia" | "ramal";
export type Resultado = { tipo: Tipo; titulo: string; detalhe: string; href: string; pontos: number };

/** Link de um manual: a página de Manuais na categoria dele, já rolada até o item. */
export const enderecoDoManual = (m: Manual) =>
  `/manuais${m.categoria ? `?categoria=${encodeURIComponent(m.categoria)}` : ""}#manual-${m.id}`;

/** Tudo o que é público e buscável, lido de uma vez (o portal tem poucas centenas de itens). */
export async function carregar(q: Consulta) {
  const [manuais, tutoriais, ramais, assuntos, noticias] = await Promise.all([
    listarManuais(q),
    listarTutoriais(q),
    listarRamais(q),
    listarAssuntos(q, { comPublicados: true }),
    // Só título e categoria: o texto das notícias é buscado no banco (ver `buscarNoPortal`).
    listarNoticias(q, { limite: 1000, semTexto: true }),
  ]);
  return { manuais, tutoriais, ramais, assuntos, noticias };
}
export type Acervo = Awaited<ReturnType<typeof carregar>>;

/** Palavras dos nomes do site, para o "Você quis dizer...?". */
export function vocabularioDe(a: Acervo) {
  return montarVocabulario([
    ...a.manuais.flatMap((m) => [m.nome, m.categoria]),
    ...a.tutoriais.flatMap((t) => [t.titulo, t.assunto]),
    ...a.ramais.map((r) => r.setor),
    ...a.noticias.map((n) => n.titulo),
  ]);
}

/** Resultados por tipo, cada lista já ordenada por relevância. */
export function buscarNoAcervo(a: Acervo, busca: string) {
  return {
    assuntos: procurar(a.assuntos, camposDoAssunto, busca).map((r) => ({ ...r.item, pontos: r.pontos })),
    manuais: procurar(a.manuais, camposDoManual, busca).map((r) => ({ ...r.item, pontos: r.pontos })),
    tutoriais: procurar(a.tutoriais, camposDoTutorial, busca).map((r) => ({ ...r.item, pontos: r.pontos })),
    ramais: procurar(a.ramais, camposDoRamal, busca).map((r) => ({ ...r.item, pontos: r.pontos })),
    noticias: procurar(a.noticias, camposDaNoticia, busca).map((r) => ({ ...r.item, pontos: r.pontos })),
  };
}

/**
 * Busca da página /busca: tudo do acervo e, nas notícias, também as que têm a palavra só no texto
 * (busca do banco), que entram depois das que combinaram pelo título.
 */
export async function buscarNoPortal(q: Consulta, busca: string) {
  const [acervo, pelaPalavra] = await Promise.all([carregar(q), paginaDeNoticias(q, { busca, porPagina: 50 })]);
  const r = buscarNoAcervo(acervo, busca);
  const vistas = new Set(r.noticias.map((n) => n.id));
  const noticias = [...r.noticias, ...pelaPalavra.itens.filter((n) => !vistas.has(n.id)).map((n) => ({ ...n, pontos: 1 }))];
  const total = r.manuais.length + r.tutoriais.length + r.ramais.length + noticias.length;
  // Sugestão de grafia só quando ajuda: a busca achou pouco ou nada pelo nome.
  const correcao = sugerirCorrecao(busca, vocabularioDe(acervo));
  return { ...r, noticias, total, correcao };
}

/** Itens das sugestões enquanto a pessoa digita: os mais relevantes de todos os tipos, misturados. */
export function sugestoes(a: Acervo, busca: string, limite = 8, so?: "manuais" | "tutoriais" | "ramais"): Resultado[] {
  const r = buscarNoAcervo(a, busca);
  const todos: Resultado[] = [
    ...r.assuntos.map((x) => ({ tipo: "assunto" as const, titulo: x.nome, detalhe: "Assunto de tutoriais", href: `/tutoriais?assunto=${x.id}`, pontos: x.pontos })),
    ...r.manuais.map((x) => ({ tipo: "manual" as const, titulo: x.nome, detalhe: x.categoria ? `Manual · ${x.categoria}` : "Manual", href: enderecoDoManual(x), pontos: x.pontos })),
    ...r.tutoriais.map((x) => ({ tipo: "tutorial" as const, titulo: x.titulo, detalhe: `Tutorial · ${x.assunto}`, href: `/tutoriais/${x.slug}`, pontos: x.pontos })),
    ...r.noticias.map((x) => ({ tipo: "noticia" as const, titulo: x.titulo, detalhe: `Notícia · ${x.categoria}`, href: `/noticias/${x.slug}`, pontos: x.pontos })),
    ...r.ramais.map((x) => ({ tipo: "ramal" as const, titulo: x.setor, detalhe: `Ramal ${x.numeros}`, href: `/ramais?q=${encodeURIComponent(x.setor)}`, pontos: x.pontos })),
  ];
  const filtro: Record<string, Tipo[]> = { manuais: ["manual"], tutoriais: ["tutorial", "assunto"], ramais: ["ramal"] };
  return todos
    .filter((x) => !so || filtro[so].includes(x.tipo))
    .sort((x, y) => y.pontos - x.pontos)
    .slice(0, limite);
}
