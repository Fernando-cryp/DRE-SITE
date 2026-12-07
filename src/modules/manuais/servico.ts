import { ErroDeUso, normalizarEmail, type Consulta } from "../usuarios/servico.ts";

/**
 * Uma ferramenta da DRE (EOL, SED...) ou um manual dela: link de acesso, PDF explicativo e e-mail de atendimento.
 * Precisa ter ao menos o link ou o PDF. A categoria (opcional) agrupa a página Manuais.
 */
export type Manual = {
  id: number; nome: string; categoria: string; descricao: string; endereco: string; email: string;
  pdfArquivo: string | null; pdfNome: string | null;
};
export type DadosManual = { id?: number; nome: string; categoria?: string; descricao: string; endereco: string; email: string };
export type Pdf = { arquivo: string; nome: string };

const SELECAO = "SELECT id, nome, categoria, descricao, endereco, email, pdf_arquivo, pdf_nome FROM manuais";

const ler = (l: Record<string, any>): Manual => ({
  id: Number(l.id), nome: String(l.nome), categoria: String(l.categoria ?? ""), descricao: String(l.descricao), endereco: String(l.endereco), email: String(l.email),
  pdfArquivo: l.pdf_arquivo || null, pdfNome: l.pdf_nome || null,
});

export async function listar(q: Consulta) {
  const linhas = await q(`${SELECAO} ORDER BY lower(unaccent(categoria)), lower(unaccent(nome))`);
  return linhas.map(ler);
}

export async function porId(q: Consulta, id: number) {
  if (!Number.isInteger(id) || id < 1) return null;
  const [linha] = await q(`${SELECAO} WHERE id = $1`, [id]);
  return linha ? ler(linha) : null;
}

/** Só links http(s) completos: nada de javascript:, data: ou caminhos soltos. */
export function enderecoValido(texto: string): string | null {
  const bruto = texto.trim();
  if (!bruto || bruto.length > 300) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(bruto) ? bruto : `https://${bruto}`);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname.includes(".") || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Valida e padroniza os campos; não consulta o banco. Sem PDF, o link é obrigatório. */
export function validar(d: DadosManual, temPdf = false) {
  const nome = d.nome.trim().replace(/\s+/g, " ");
  const categoria = (d.categoria ?? "").trim().replace(/\s+/g, " ");
  const descricao = d.descricao.trim().replace(/\s+/g, " ");
  const informado = d.endereco.trim();
  const endereco = informado ? enderecoValido(informado) : "";
  const email = d.email.trim() ? normalizarEmail(d.email) : "";
  if (!nome || nome.length > 60) throw new ErroDeUso("Informe o nome da ferramenta (até 60 letras).");
  if (categoria.length > 40) throw new ErroDeUso("A categoria deve ter até 40 letras.");
  if (descricao.length > 200) throw new ErroDeUso("A descrição deve ter até 200 letras.");
  if (endereco === null) throw new ErroDeUso("Informe o link completo de acesso, começando por https://.");
  if (!endereco && !temPdf) throw new ErroDeUso("Informe o link de acesso ou envie um PDF explicativo.");
  // Qualquer domínio: a caixa compartilhada pode ser de outro órgão.
  if (email && (email.length > 120 || !/^[a-z0-9._+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(email)))
    throw new ErroDeUso("Informe um e-mail válido ou deixe o campo vazio.");
  return { nome, categoria, descricao, endereco, email };
}

/**
 * Cria (sem id) ou altera uma ferramenta. `pdf` é o arquivo novo; `remover` tira o atual.
 * Devolve o PDF que deixou de ser usado, para ser apagado do disco.
 */
export async function salvar(q: Consulta, d: DadosManual, mudanca: { pdf?: Pdf; remover?: boolean } = {}) {
  const anterior = d.id ? await porId(q, d.id) : null;
  if (d.id && !anterior) throw new ErroDeUso("Ferramenta não encontrada. Recarregue a página.");
  const troca = Boolean(mudanca.pdf || mudanca.remover);
  const pdf = troca ? mudanca.pdf ?? null : anterior?.pdfArquivo ? { arquivo: anterior.pdfArquivo, nome: anterior.pdfNome ?? "" } : null;
  const v = validar(d, Boolean(pdf));
  const [repetido] = await q("SELECT id FROM manuais WHERE lower(nome) = lower($1) AND id <> $2", [v.nome, d.id ?? 0]);
  if (repetido) throw new ErroDeUso("Essa ferramenta já está na lista.");
  const valores = [v.nome, v.descricao, v.endereco, v.email, pdf?.arquivo ?? "", pdf?.nome ?? "", v.categoria];
  if (d.id) {
    await q(
      `UPDATE manuais SET nome = $2, descricao = $3, endereco = $4, email = $5,
       pdf_arquivo = NULLIF($6, ''), pdf_nome = NULLIF($7, ''), categoria = $8 WHERE id = $1`,
      [d.id, ...valores],
    );
  } else {
    await q(
      "INSERT INTO manuais (nome, descricao, endereco, email, pdf_arquivo, pdf_nome, categoria) VALUES ($1, $2, $3, $4, NULLIF($5, ''), NULLIF($6, ''), $7)",
      valores,
    );
  }
  return troca ? anterior?.pdfArquivo ?? null : null;
}

/** Devolve o PDF da ferramenta excluída, para ser apagado do disco. */
export async function excluir(q: Consulta, id: number) {
  const anterior = await porId(q, id);
  if (!anterior) return null;
  await q("DELETE FROM manuais WHERE id = $1", [id]);
  return anterior.pdfArquivo;
}

export const SEM_CATEGORIA = "Outras ferramentas";

/** Agrupa a lista (já ordenada por categoria), mantendo a ordem. Sem categoria vai para "Outras ferramentas". */
export function porCategoria(lista: Manual[]) {
  const grupos = new Map<string, Manual[]>();
  for (const m of lista) {
    const nome = m.categoria || SEM_CATEGORIA;
    grupos.set(nome, [...(grupos.get(nome) ?? []), m]);
  }
  return [...grupos].map(([categoria, itens]) => ({ categoria, itens }));
}

/** Quando o link aponta direto para um arquivo do Office, devolve o tipo ("DOCX", "PPTX"...) para o botão dizer "Baixar". */
export function tipoDeArquivo(endereco: string) {
  try {
    return new URL(endereco).pathname.match(/\.(docx?|xlsx?|xlsm|pptx?)$/i)?.[1].toUpperCase() ?? null;
  } catch {
    return null;
  }
}
