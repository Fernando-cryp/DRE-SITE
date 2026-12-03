/** Texto simples em parágrafos e listas. O React escapa tudo: nenhum HTML é interpretado. */
export function Texto({ conteudo }: { conteudo: string }) {
  return conteudo.split(/\n\s*\n/).filter((b) => b.trim()).map((bloco, i) => {
    const linhas = bloco.split("\n").filter((l) => l.trim());
    if (linhas.every((l) => /^\s*\d+[.)]\s+/.test(l)))
      return (
        <ol key={i} start={parseInt(linhas[0]!, 10)}>
          {linhas.map((l, j) => <li key={j}>{l.replace(/^\s*\d+[.)]\s+/, "")}</li>)}
        </ol>
      );
    if (linhas.every((l) => /^\s*-\s+/.test(l)))
      return <ul key={i} className="marcadores">{linhas.map((l, j) => <li key={j}>{l.replace(/^\s*-\s+/, "")}</li>)}</ul>;
    return <p key={i} className="paragrafo">{bloco}</p>;
  });
}
