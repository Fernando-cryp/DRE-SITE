import Link from "next/link";
import { Icone } from "./Icones";

/** Números a mostrar: primeira, última e vizinhas da atual, com reticências entre os saltos. */
export function numerosDaPaginacao(atual: number, total: number): (number | "…")[] {
  const lista = [...new Set([1, total, atual - 1, atual, atual + 1])].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  return lista.flatMap((n, i) => (i > 0 && n - lista[i - 1]! > 1 ? ["…" as const, n] : [n]));
}

export function Paginacao({ pagina, paginas, endereco }: { pagina: number; paginas: number; endereco: (p: number) => string }) {
  if (paginas <= 1) return null;
  return (
    <nav className="paginacao" aria-label="Páginas">
      {pagina > 1
        ? <Link href={endereco(pagina - 1)} rel="prev"><Icone nome="voltarSeta" /><span className="oculto">Página anterior</span></Link>
        : <span className="desativado" aria-hidden="true"><Icone nome="voltarSeta" /></span>}
      {numerosDaPaginacao(pagina, paginas).map((n, i) =>
        n === "…"
          ? <span key={`r${i}`} className="reticencias" aria-hidden="true">…</span>
          : n === pagina
            ? <span key={n} className="pagina-numero" aria-current="page"><span className="oculto">Página </span>{n}</span>
            : <Link key={n} href={endereco(n)} className="pagina-numero"><span className="oculto">Página </span>{n}</Link>,
      )}
      {pagina < paginas
        ? <Link href={endereco(pagina + 1)} rel="next"><Icone nome="avancarSeta" /><span className="oculto">Próxima página</span></Link>
        : <span className="desativado" aria-hidden="true"><Icone nome="avancarSeta" /></span>}
    </nav>
  );
}
