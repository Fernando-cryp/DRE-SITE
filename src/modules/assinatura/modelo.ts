/**
 * Assinatura de e-mail no padrão do modelo oficial da DRE ("Modelo Assinatura (SERVIDOR).pptx"):
 * logo da SME à esquerda, traço preto vertical e o texto à direita (nome em Arial Black 14pt, o resto em Arial 7pt).
 * O HTML usa tabela e estilos em cada elemento, que é o formato que o Outlook respeita.
 */
export type DadosAssinatura = { nome: string; cargo: string; setor: string; email: string; telefone: string };

/** Linhas fixas do modelo oficial, depois do telefone. */
export const LINHAS_FIXAS = [
  "Diretoria Regional de Educação Pirituba | Jaraguá – DRE PJ",
  "Rua Aurélia, 996, Vila Romana",
  "05046 000 | São Paulo | SP",
];
export const SITE = "https://educacao.sme.prefeitura.sp.gov.br";
export const LOGO_ALT = "Prefeitura de São Paulo – Secretaria de Educação";
/** Tamanho em que o logo aparece (o arquivo tem o dobro, para telas de alta resolução). */
export const LOGO_PX = 86;

const espacos = (s: string) => s.trim().replace(/\s+/g, " ");

export function limpar(d: DadosAssinatura): DadosAssinatura {
  return {
    nome: espacos(d.nome), cargo: espacos(d.cargo), setor: espacos(d.setor),
    email: d.email.trim().toLowerCase(), telefone: espacos(d.telefone),
  };
}

export function validar(d: DadosAssinatura): string[] {
  const erros: string[] = [];
  if (!d.nome) erros.push("Informe o nome.");
  if (!d.cargo) erros.push("Informe o cargo.");
  if (!/^[^\s@"<>]+@[^\s@"<>]+\.[^\s@"<>]+$/.test(d.email)) erros.push("Informe um e-mail válido.");
  return erros;
}

/**
 * "6890" (ou "6890, 6891") vira "11 3397-6890", usando o prefixo do tronco da DRE ("3397-6800"). Outros formatos: vazio.
 * O tronco vem por parâmetro: este arquivo também roda no navegador e não pode importar módulos do servidor.
 */
export function telefoneDoRamal(numeros: string, tronco: string): string {
  const ramal = numeros.split(",")[0]?.trim() ?? "";
  const prefixo = tronco.split("-")[0];
  return /^\d{4}$/.test(ramal) && prefixo ? `11 ${prefixo}-${ramal}` : "";
}

const linhaDoCargo = (d: DadosAssinatura) => (d.setor ? `${d.cargo} – ${d.setor}` : d.cargo);

const escapar = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const FONTE = "font-family:Arial,Helvetica,sans-serif";
const linha = (conteudo: string, tamanho = "7pt") =>
  `<p style="margin:0;${FONTE};font-size:${tamanho};line-height:1.35;color:#000000;">${conteudo}</p>`;

export function htmlDaAssinatura(d: DadosAssinatura, logoSrc: string): string {
  const email = validar({ ...d, nome: "x", cargo: "x" }).length ? "" : d.email;
  const partes = [
    `<p style="margin:0;font-family:'Arial Black',Arial,sans-serif;font-size:14pt;line-height:1.25;color:#000000;">${escapar(d.nome)}</p>`,
    linha(escapar(linhaDoCargo(d))),
    linha("&nbsp;", "5pt"),
    email
      ? linha(`<a href="mailto:${escapar(email)}" style="color:#000000;text-decoration:underline;">${escapar(email)}</a>`)
      : "",
    d.telefone ? linha(`Tel.: ${escapar(d.telefone)}`) : "",
    ...LINHAS_FIXAS.map((t) => linha(escapar(t))),
    linha(`<a href="${SITE}" style="color:#0000FF;text-decoration:underline;">${SITE}</a>`),
  ];
  return (
    `<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;${FONTE};color:#000000;">` +
    `<tr>` +
    `<td style="padding:0 10px 0 0;vertical-align:middle;">` +
    `<img src="${escapar(logoSrc)}" width="${LOGO_PX}" height="${LOGO_PX}" alt="${LOGO_ALT}" style="display:block;border:0;width:${LOGO_PX}px;height:${LOGO_PX}px;">` +
    `</td>` +
    `<td style="border-left:2px solid #000000;padding:2px 0 2px 8px;vertical-align:top;">${partes.join("")}</td>` +
    `</tr></table>`
  );
}

/** A mesma assinatura em texto simples (para programas que não aceitam HTML). */
export function textoDaAssinatura(d: DadosAssinatura): string {
  const contato = [d.email, d.telefone ? `Tel.: ${d.telefone}` : ""].filter(Boolean);
  return [d.nome, linhaDoCargo(d), "", ...contato, ...LINHAS_FIXAS, SITE].join("\n");
}
