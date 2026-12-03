import type { Metadata } from "next";
import Link from "next/link";
import { AcoesEditor } from "@/components/AcoesEditor";
import { BotaoImprimir } from "@/components/BotaoImprimir";
import { Icone } from "@/components/Icones";
import { Titulo } from "@/components/Titulo";
import { consulta } from "@/db";
import { instituicao } from "@/lib/instituicao";
import { usuarioAtual } from "@/lib/sessao";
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
  const busca = String((await searchParams).q ?? "").slice(0, 80);
  const lista = await listar(consulta, busca);

  return (
    <>
      <Titulo titulo="Ramais" texto={`Telefone geral da DRE: ${instituicao.telefone}`} icone="telefone" />
      <div className="faixa secao ramais">
        <form action="/ramais" className="busca" role="search">
          <label htmlFor="q" className="oculto">Buscar setor ou ramal</label>
          <div className="busca-campo">
            <Icone nome="lupa" />
            <input id="q" name="q" type="search" key={busca} defaultValue={busca} placeholder="Setor ou número do ramal" />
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
