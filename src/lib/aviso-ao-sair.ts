type Link = { href: string; target: string; download: boolean };
type Clique = { botao: number; ctrl: boolean; meta: boolean; shift: boolean; alt: boolean };

/**
 * O clique neste link tira a pessoa da página atual (e faria perder o que foi digitado)?
 * Não conta: nova aba, download, botão do meio, Ctrl/Shift+clique, âncora na mesma página, mailto/tel.
 */
export function saiDaPagina(link: Link, clique: Clique, atual: string) {
  if (clique.botao !== 0 || clique.ctrl || clique.meta || clique.shift || clique.alt) return false;
  if (link.download || (link.target && link.target !== "_self")) return false;
  const destino = new URL(link.href, atual);
  if (destino.protocol !== "http:" && destino.protocol !== "https:") return false;
  const origem = new URL(atual);
  return !(destino.origin === origem.origin && destino.pathname === origem.pathname && destino.search === origem.search);
}
