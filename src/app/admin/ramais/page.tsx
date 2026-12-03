import Link from "next/link";
import { FormAcao } from "@/components/FormAcao";
import { FormularioRamal } from "@/components/FormulariosRamal";
import { TituloGestao } from "@/components/Gestao";
import { Icone } from "@/components/Icones";
import { consulta } from "@/db";
import { exigirEditorTic } from "@/lib/sessao";
import { acaoExcluirRamal } from "@/modules/ramais/acoes";
import { listar } from "@/modules/ramais/servico";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ramais" };

export default async function GerenciarRamais() {
  await exigirEditorTic();
  const lista = await listar(consulta);
  return (
    <>
      <TituloGestao titulo="Ramais" texto="Inclua, altere ou exclua os ramais dos setores. As mudanças aparecem na hora para todos.">
        <Link href="/ramais" className="botao botao-claro"><Icone nome="olho" />Ver lista pública</Link>
      </TituloGestao>
      <div className="pilha">
        <section className="painel painel-destaque">
          <h2>Novo setor</h2>
          <FormularioRamal />
        </section>
        <section>
          <h2 style={{ fontSize: "1.15rem", marginBottom: ".75rem" }}>Setores cadastrados ({lista.length})</h2>
          {lista.length === 0 ? (
            <div className="vazio"><Icone nome="telefone" /><strong>Nenhum setor cadastrado</strong></div>
          ) : (
            <ul className="lista">
              {lista.map((r) => (
                <li key={r.id} className="item-ramal">
                  <FormularioRamal ramal={r} />
                  <details className="cancelar">
                    <summary>Excluir {r.setor}</summary>
                    <FormAcao acao={acaoExcluirRamal} campos={{ id: r.id }}>
                      <button type="submit" className="perigo">Confirmar exclusão</button>
                    </FormAcao>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
