/**
 * Busca tolerante a erros de digitação, feita em memória (o portal tem poucas centenas de itens).
 *
 * - Ignora acentos, maiúsculas e hífens ("E-mail" = "email").
 * - Aceita começo de palavra ("atrib" acha "atribuição").
 * - Aceita erros de digitação em proporção ao tamanho da palavra ("tiket" acha "ticket").
 *   Palavras de até 3 letras ("sei", "eol") e termos com números só valem exatos ou como começo de palavra.
 * - Todas as palavras buscadas precisam aparecer no item; palavras como "de" e "para" são ignoradas.
 * - A relevância soma o que combinou em cada campo, com peso maior para o nome.
 */

/** Minúsculas, sem acentos; hífen entre letras some ("e-mail" vira "email") e o resto da pontuação vira espaço. */
export function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/(\p{L})-(?=\p{L})/gu, "$1").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export const palavrasDe = (texto: string) => normalizar(texto).split(" ").filter(Boolean);

const VAZIAS = new Set(["a", "o", "as", "os", "e", "de", "da", "do", "das", "dos", "em", "no", "na", "nos", "nas", "um", "uma", "para", "pra", "por", "com", "como", "que", "ao"]);

/** Palavras da busca (até 8), sem as vazias; se só houver vazias, usa todas. */
export function termosDe(busca: string) {
  const todas = palavrasDe(busca).slice(0, 8);
  const uteis = todas.filter((p) => !VAZIAS.has(p));
  return uteis.length ? uteis : todas;
}

/** Quantos erros de digitação cada termo admite, pelo tamanho. */
export function tolerancia(termo: string) {
  if (/\d/.test(termo) || termo.length <= 3) return 0;
  return termo.length <= 5 ? 1 : 2;
}

/** Distância de edição com troca de letras vizinhas (Damerau, versão OSA). Para cedo quando passa de `limite`. */
export function distancia(a: string, b: string, limite = Infinity) {
  if (Math.abs(a.length - b.length) > limite) return limite + 1;
  let anterior2: number[] = [];
  let anterior = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const atual = [i];
    let menor = i;
    for (let j = 1; j <= b.length; j++) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1;
      let valor = Math.min(anterior[j] + 1, atual[j - 1] + 1, anterior[j - 1] + custo);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) valor = Math.min(valor, anterior2[j - 2] + 1);
      atual.push(valor);
      menor = Math.min(menor, valor);
    }
    if (menor > limite) return limite + 1;
    anterior2 = anterior;
    anterior = atual;
  }
  return anterior[b.length];
}

/** Quanto um termo combina com uma palavra: 10 exato, 7 começo, 4 parte da palavra, até 4 aproximado. 0 = não combina. */
export function combinacao(termo: string, palavra: string, aproximado: boolean) {
  if (palavra === termo) return 10;
  if (palavra.startsWith(termo)) return 7;
  if (termo.length >= 3 && palavra.includes(termo)) return 4;
  const tol = aproximado ? tolerancia(termo) : 0;
  if (!tol) return 0;
  const d = distancia(termo, palavra, tol);
  if (d <= tol) return d === 1 ? 4 : 2;
  // Começo de palavra digitado com erro: "atribuisao" em "atribuicao".
  if (termo.length >= 5 && palavra.length > termo.length && distancia(termo, palavra.slice(0, termo.length), 1) <= 1) return 3;
  return 0;
}

/** Um texto do item, com peso na relevância. `aproximado`: aceita erros de digitação (use em nomes, não em textos longos). */
export type Campo = { texto: string; peso: number; aproximado?: boolean };

/**
 * Pontos do item para a busca; 0 quando alguma palavra buscada não aparece em nenhum campo.
 * Cada palavra soma a melhor combinação de cada campo: "SEI" no nome e na categoria vale mais que só no nome.
 */
export function pontuar(campos: Campo[], busca: string) {
  const termos = termosDe(busca);
  if (!termos.length) return 0;
  const preparados = campos.map((c) => ({ ...c, palavras: [...new Set(palavrasDe(c.texto))], inteiro: normalizar(c.texto) }));
  let total = 0;
  for (const termo of termos) {
    let soma = 0;
    for (const c of preparados) {
      let melhor = 0;
      for (const p of c.palavras) melhor = Math.max(melhor, combinacao(termo, p, Boolean(c.aproximado)));
      soma += melhor * c.peso;
    }
    if (!soma) return 0;
    total += soma;
  }
  // A frase inteira no campo principal vale mais ("acesso ao sei" em "Acesso ao SEI").
  const frase = normalizar(busca);
  const principal = preparados[0];
  if (principal && frase.includes(" ") && principal.inteiro.includes(frase)) total += 10 * principal.peso;
  if (principal && principal.inteiro === frase) total += 5 * principal.peso;
  return total;
}

/** Ordena por relevância (empate: ordem original) e descarta o que não combina. */
export function procurar<T>(itens: T[], campos: (item: T) => Campo[], busca: string) {
  return itens
    .map((item, ordem) => ({ item, ordem, pontos: pontuar(campos(item), busca) }))
    .filter((r) => r.pontos > 0)
    .sort((a, b) => b.pontos - a.pontos || a.ordem - b.ordem);
}

/**
 * "Você quis dizer...?": troca cada termo que não existe no vocabulário do site pela palavra mais parecida.
 * Devolve null quando não há o que corrigir. O vocabulário guarda a grafia original ("SEI", "Presença").
 */
export function sugerirCorrecao(busca: string, vocabulario: Map<string, string>) {
  const termos = termosDe(busca);
  let mudou = false;
  const corrigidos = termos.map((termo) => {
    if (/\d/.test(termo) || termo.length < 3 || vocabulario.has(termo)) return termo;
    for (const palavra of vocabulario.keys()) if (palavra.startsWith(termo)) return termo;
    const limite = Math.max(1, tolerancia(termo));
    let melhor: string | null = null;
    let menor = limite + 1;
    for (const palavra of vocabulario.keys()) {
      const d = distancia(termo, palavra, limite);
      if (d < menor) { menor = d; melhor = palavra; }
    }
    if (!melhor) return termo;
    mudou = true;
    return melhor;
  });
  return mudou ? corrigidos.map((t) => vocabulario.get(t) ?? t).join(" ") : null;
}

/** Junta as palavras (3 letras ou mais) dos textos, guardando a grafia em que aparecem. */
export function montarVocabulario(textos: string[]) {
  const vocabulario = new Map<string, string>();
  for (const texto of textos) {
    for (const original of texto.split(/[^\p{L}\p{N}-]+/u)) {
      const chave = normalizar(original);
      if (chave.length >= 3 && !chave.includes(" ") && !vocabulario.has(chave)) vocabulario.set(chave, original);
    }
  }
  return vocabulario;
}
