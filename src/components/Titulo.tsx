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

/**
 * Cabeçalho das páginas internas, no formato da placa de identificação do Manual de Identidade Visual (p. 37):
 * faixa no azul institucional com trilha, título, descrição e complemento à esquerda e, se houver `acao`,
 * um traço branco vertical seguido da ação principal da página.
 */
export function Titulo({ titulo, texto, trilha, acao, children }: {
  titulo: string; texto?: string; trilha?: Passo[]; acao?: ReactNode; children?: ReactNode;
}) {
  return (
    <div className="cabecalho-pagina">
      <div className="faixa placa-linha">
        <div>
          <Trilha passos={[...(trilha ?? []), { rotulo: titulo }]} />
          <h1>{titulo}</h1>
          {texto && <p>{texto}</p>}
          {children}
        </div>
        {acao && (
          <>
            <span className="placa-traco" aria-hidden="true" />
            <div className="placa-acao">{acao}</div>
          </>
        )}
      </div>
    </div>
  );
}
