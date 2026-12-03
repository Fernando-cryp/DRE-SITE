import { existsSync } from "node:fs";
import path from "node:path";

/**
 * Arquivos de public/fotos que existem, conferidos no disco no máximo uma vez por minuto.
 * Uma foto colocada (ou retirada) com o portal ligado passa a valer em até 1 minuto.
 */
const MINUTO = 60_000;
const conferidas = new Map<string, { existe: boolean; em: number }>();
function temFoto(arquivo: string, agora = Date.now()) {
  const anterior = conferidas.get(arquivo);
  if (anterior && agora - anterior.em < MINUTO) return anterior.existe;
  const existe = existsSync(path.join(process.cwd(), "public", "fotos", arquivo));
  conferidas.set(arquivo, { existe, em: agora });
  return existe;
}

/**
 * Mostra a foto somente se o arquivo existir em public/fotos.
 * Largura e altura (proporção 21:9, a mesma do CSS) reservam o espaço antes de a imagem carregar,
 * para a página não "pular". O CSS ajusta o tamanho real à tela.
 */
export function Foto({ arquivo, descricao, className }: { arquivo: string; descricao: string; className: string }) {
  if (!temFoto(arquivo)) return null;
  return <img src={`/fotos/${arquivo}`} alt={descricao} className={className} width={1680} height={720} decoding="async" />;
}
