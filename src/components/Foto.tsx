import { existsSync } from "node:fs";
import path from "node:path";

/** Mostra a foto somente se o arquivo existir em public/fotos. */
export function Foto({ arquivo, descricao, className }: { arquivo: string; descricao: string; className: string }) {
  if (!existsSync(path.join(process.cwd(), "public", "fotos", arquivo))) return null;
  return <img src={`/fotos/${arquivo}`} alt={descricao} className={className} />;
}
