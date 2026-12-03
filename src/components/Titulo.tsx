import Link from "next/link";
import { Icone, type NomeIcone } from "./Icones";

export type Passo = { href?: string; rotulo: string };

/** Cabeçalho das páginas internas: trilha de navegação, ícone, título e descrição. */
export function Titulo({ titulo, texto, icone, trilha }: { titulo: string; texto?: string; icone?: NomeIcone; trilha?: Passo[] }) {
  const passos: Passo[] = [{ href: "/", rotulo: "Início" }, ...(trilha ?? []), { rotulo: titulo }];
  return (
    <div className="cabecalho-pagina">
      <div className="faixa">
        <nav aria-label="Você está em" className="trilha">
          <ol>
            {passos.map((p, i) =>
              i === passos.length - 1
                ? <li key={i}><span aria-current="page">{p.rotulo}</span></li>
                : <li key={i}><Link href={p.href ?? "/"}>{p.rotulo}</Link></li>,
            )}
          </ol>
        </nav>
        <div className="cabecalho-pagina-linha">
          {icone && <span className="cabecalho-pagina-icone"><Icone nome={icone} /></span>}
          <div>
            <h1>{titulo}</h1>
            {texto && <p>{texto}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
