import type { ReactNode } from "react";
import Link from "next/link";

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
          <li key={i}>
            {p.href ? <Link href={p.href}>{p.rotulo}</Link> : <span aria-current={i === todos.length - 1 ? "page" : undefined}>{p.rotulo}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Cabeçalho das páginas internas: trilha de navegação, título, descrição e, se houver, um complemento. */
export function Titulo({ titulo, texto, trilha, children }: {
  titulo: string; texto?: string; trilha?: Passo[]; children?: ReactNode;
}) {
  return (
    <div className="cabecalho-pagina">
      <div className="faixa">
        <Trilha passos={[...(trilha ?? []), { rotulo: titulo }]} />
        <h1>{titulo}</h1>
        {texto && <p>{texto}</p>}
        {children}
      </div>
    </div>
  );
}
