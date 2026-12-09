import type { Metadata } from "next";
import Link from "next/link";
import { FormAcao } from "@/components/FormAcao";
import { FormularioManual } from "@/components/FormulariosManual";
import { TituloGestao } from "@/components/Gestao";
import { Icone } from "@/components/Icones";
import { consulta } from "@/db";
import { exigirEditorTic } from "@/lib/sessao";
import { acaoExcluirManual } from "@/modules/manuais/acoes";
import { listar, porCategoria } from "@/modules/manuais/servico";
import { usaBlob } from "@/lib/uploads";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Manuais" };

export default async function GerenciarManuais() {
  await exigirEditorTic();
  const lista = await listar(consulta);
  const grupos = porCategoria(lista);
  return (
    <>
      <TituloGestao titulo="Manuais" texto="Links de acesso e PDFs explicativos das ferramentas da DRE (EOL, SED...), agrupados por categoria. As mudanças aparecem na hora para todos.">
        <Link href="/manuais" className="botao botao-claro"><Icone nome="olho" />Ver página pública</Link>
      </TituloGestao>
      <datalist id="categorias-manuais">
        {grupos.filter((g) => g.itens[0].categoria).map((g) => <option key={g.categoria} value={g.categoria} />)}
      </datalist>
      <div className="pilha">
        <section className="painel painel-destaque">
          <h2>Nova ferramenta</h2>
          <FormularioManual envioDireto={usaBlob()} />
        </section>
        <section>
          <h2 className="gestao-subtitulo">Ferramentas cadastradas ({lista.length})</h2>
          {lista.length === 0 ? (
            <div className="vazio"><Icone nome="janela" /><strong>Nenhuma ferramenta cadastrada</strong></div>
          ) : (
            // Um bloco por categoria, fechado: com dezenas de itens, a página fica navegável.
            grupos.map((g) => (
              <details key={g.categoria} className="grupo-gestao">
                <summary>{g.categoria} <span className="selo">{g.itens.length}</span></summary>
                <ul className="lista">
                  {g.itens.map((m) => (
                    <li key={m.id} className="item-ramal">
                      <FormularioManual manual={m} envioDireto={usaBlob()} />
                      <details className="cancelar">
                        <summary>Excluir {m.nome}</summary>
                        <FormAcao acao={acaoExcluirManual} campos={{ id: m.id }}>
                          <button type="submit" className="perigo">Confirmar exclusão</button>
                        </FormAcao>
                      </details>
                    </li>
                  ))}
                </ul>
              </details>
            ))
          )}
        </section>
      </div>
    </>
  );
}
