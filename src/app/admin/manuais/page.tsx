import type { Metadata } from "next";
import Link from "next/link";
import { FormAcao } from "@/components/FormAcao";
import { FormularioManual } from "@/components/FormulariosManual";
import { TituloGestao } from "@/components/Gestao";
import { Icone } from "@/components/Icones";
import { consulta } from "@/db";
import { exigirEditorTic } from "@/lib/sessao";
import { acaoExcluirManual } from "@/modules/manuais/acoes";
import { listar } from "@/modules/manuais/servico";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Manuais" };

export default async function GerenciarManuais() {
  await exigirEditorTic();
  const lista = await listar(consulta);
  return (
    <>
      <TituloGestao titulo="Manuais" texto="Links de acesso e PDFs explicativos das ferramentas da DRE (EOL, SED...). As mudanças aparecem na hora para todos.">
        <Link href="/manuais" className="botao botao-claro"><Icone nome="olho" />Ver página pública</Link>
      </TituloGestao>
      <div className="pilha">
        <section className="painel painel-destaque">
          <h2>Nova ferramenta</h2>
          <FormularioManual />
        </section>
        <section>
          <h2 className="gestao-subtitulo">Ferramentas cadastradas ({lista.length})</h2>
          {lista.length === 0 ? (
            <div className="vazio"><Icone nome="janela" /><strong>Nenhuma ferramenta cadastrada</strong></div>
          ) : (
            <ul className="lista">
              {lista.map((m) => (
                <li key={m.id} className="item-ramal">
                  <FormularioManual manual={m} />
                  <details className="cancelar">
                    <summary>Excluir {m.nome}</summary>
                    <FormAcao acao={acaoExcluirManual} campos={{ id: m.id }}>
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
