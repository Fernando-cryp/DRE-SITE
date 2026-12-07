import type { Metadata } from "next";
import Link from "next/link";
import { AcoesEditor } from "@/components/AcoesEditor";
import { Icone } from "@/components/Icones";
import { Titulo } from "@/components/Titulo";
import { consulta } from "@/db";
import { usuarioAtual } from "@/lib/sessao";
import { listar, type Manual } from "@/modules/manuais/servico";
// Manuais, ramais e tutoriais são editados pelo mesmo papel (administrador ou editor TIC).
import { podeEditar } from "@/modules/tutoriais/servico";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Manuais",
  description: "Links de acesso às ferramentas usadas na DRE Pirituba/Jaraguá, como EOL e SED.",
  alternates: { canonical: "/manuais" },
};

export default async function Manuais() {
  const usuario = await usuarioAtual();
  let lista: Manual[] | null;
  try {
    lista = await listar(consulta);
  } catch (erro) {
    console.error("Manuais: falha ao consultar o banco:", erro);
    lista = null;
  }
  return (
    <>
      <Titulo
        titulo="Manuais"
        texto="Acesse as ferramentas da DRE e veja os PDFs explicativos. Os links abrem em uma nova aba."
        acao={<>
          <p><strong>Precisa de ajuda com uma ferramenta?</strong> Veja o PDF explicativo ou fale com a equipe de TIC.</p>
          <Link href="/suporte" className="botao"><Icone nome="ajuda" />Central de suporte</Link>
        </>}
      />
      <div className="faixa secao">
        {podeEditar(usuario) && <AcoesEditor gerenciar={{ href: "/admin/manuais", rotulo: "Gerenciar manuais" }} />}
        {lista === null ? (
          <div className="vazio"><Icone nome="alerta" /><p>Não foi possível carregar a lista agora. Tente novamente em instantes.</p></div>
        ) : lista.length === 0 ? (
          <div className="vazio"><Icone nome="janela" /><p>Nenhuma ferramenta cadastrada ainda.</p></div>
        ) : (
          <ul className="linhas manuais">
            {lista.map((m) => (
              <li key={m.id} className="manual-item">
                <div>
                  <h2 className="linha-titulo">{m.nome}</h2>
                  {m.descricao && <p>{m.descricao}</p>}
                  {m.email && <p className="manual-email"><Icone nome="envelope" />Atendimento: <a href={`mailto:${m.email}`}>{m.email}</a></p>}
                </div>
                <p className="manual-acoes">
                  {m.endereco && (
                    <a href={m.endereco} target="_blank" rel="noopener noreferrer" className="botao">
                      Acessar {m.nome}<Icone nome="externo" /><span className="oculto"> (abre em nova aba)</span>
                    </a>
                  )}
                  {m.pdfArquivo && (
                    <>
                      <a href={`/manuais/${m.id}/pdf`} target="_blank" rel="noreferrer" className="botao botao-claro">
                        <Icone nome="pdf" />Ver PDF<span className="oculto"> explicativo de {m.nome} (abre em nova aba)</span>
                      </a>
                      <a href={`/manuais/${m.id}/pdf?baixar=1`} className="botao botao-claro">
                        <Icone nome="baixar" />Baixar<span className="oculto"> o PDF de {m.nome}</span>
                      </a>
                    </>
                  )}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
