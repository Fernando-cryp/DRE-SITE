import Link from "next/link";
import { Icone, type NomeIcone } from "./Icones";

export type Passo = { href?: string; rotulo: string };

/**
 * Trilha "Início / … / página atual". Começa sempre por Início.
 * O último passo sem endereço é a página atual (aria-current); passos com endereço viram links.
 */
export function Trilha({ passos }: { passos: Passo[] }) {
  const todos: Passo[] = [{ href: "/", rotulo: "Início" }, ...passos];
  return (
    <nav aria-label="Você está em" className="trilha">
      <ol>
        {todos.map((p, i) => (
          <li key={i}>{p.href ? <Link href={p.href}>{p.rotulo}</Link> : <span aria-current="page">{p.rotulo}</span>}</li>
        ))}
      </ol>
    </nav>
  );
}

/** Cabeçalho das páginas internas: trilha de navegação, ícone, título e descrição. */
export function Titulo({ titulo, texto, icone, trilha }: { titulo: string; texto?: string; icone?: NomeIcone; trilha?: Passo[] }) {
  return (
    <div className="cabecalho-pagina">
      <div className="faixa">
        <Trilha passos={[...(trilha ?? []), { rotulo: titulo }]} />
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
