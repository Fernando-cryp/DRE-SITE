import type { Metadata } from "next";
import Link from "next/link";
import { AcoesEditor } from "@/components/AcoesEditor";
import { BotaoImprimir } from "@/components/BotaoImprimir";
import { CampoBusca } from "@/components/CampoBusca";
import { Icone } from "@/components/Icones";
import { Titulo } from "@/components/Titulo";
import { consulta } from "@/db";
import { procurar } from "@/lib/busca";
import { instituicao } from "@/lib/instituicao";
import { usuarioAtual } from "@/lib/sessao";
import { camposDoRamal } from "@/modules/busca/servico";
import { listar } from "@/modules/ramais/servico";
// Ramais e tutoriais são editados pelo mesmo papel (administrador ou editor TIC).
import { podeEditar } from "@/modules/tutoriais/servico";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ q?: string }> }): Promise<Metadata> {
  const { q } = await searchParams;
  return {
    title: "Ramais",
    description: "Ramais telefônicos dos setores da DRE Pirituba/Jaraguá, com busca por setor ou número.",
    alternates: { canonical: "/ramais" },
    // Resultado de busca não é indexado como página própria.
    robots: q ? { index: false, follow: true } : undefined,
  };
}

export default async function Ramais({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const usuario = await usuarioAtual();
  const busca = String((await searchParams).q ?? "").trim().slice(0, 80);
  // Busca tolerante a erros de digitação no setor; o número do ramal só vale exato ou pelo começo.
  const todos = await listar(consulta);
  const lista = busca ? procurar(todos, camposDoRamal, busca).map((r) => r.item) : todos;

  return (
    <>
      <Titulo titulo="Ramais" texto={`Telefone geral da DRE: ${instituicao.telefone}`} />
      <div className="faixa secao ramais">
        <form action="/ramais" className="busca" role="search">
          <label htmlFor="q" className="oculto">Buscar setor ou ramal</label>
          <div className="busca-campo">
            <Icone nome="lupa" />
            <CampoBusca key={busca} id="q" valor={busca} placeholder="Setor ou número do ramal" em="ramais" maxLength={80} />
            <button type="submit">Buscar</button>
          </div>
        </form>
        {podeEditar(usuario) && <AcoesEditor gerenciar={{ href: "/admin/ramais", rotulo: "Gerenciar ramais" }} />}
        {lista.length ? (
          <>
            <p className="acoes-editor"><BotaoImprimir /></p>
            <table className="tabela-ramais">
              <thead><tr><th scope="col">Setor</th><th scope="col">Ramal</th></tr></thead>
              <tbody>
                {lista.map((r) => <tr key={r.id}><th scope="row">{r.setor}</th><td>{r.numeros}</td></tr>)}
              </tbody>
            </table>
          </>
        ) : (
          <div className="vazio"><Icone nome="telefone" /><p>{busca ? <>Nada encontrado. <Link href="/ramais">Ver todos os ramais</Link>.</> : "Nenhum ramal cadastrado."}</p></div>
        )}
      </div>
    </>
  );
}
