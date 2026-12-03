import Link from "next/link";
import { Icone } from "./Icones";

type Acao = { href: string; rotulo: string };

/** Atalhos de edição mostrados a editores nas páginas públicas, com o mesmo desenho em todas as áreas. */
export function AcoesEditor({ novo, gerenciar }: { novo?: Acao; gerenciar: Acao }) {
  return (
    <p className="acoes-editor">
      {novo && <Link href={novo.href} className="botao"><Icone nome="mais" />{novo.rotulo}</Link>}
      <Link href={gerenciar.href} className="botao botao-claro"><Icone nome="painel" />{gerenciar.rotulo}</Link>
    </p>
  );
}
