import Link from "next/link";
import { Assuntos } from "@/components/FormulariosTutorial";
import { TituloGestao } from "@/components/Gestao";
import { Icone } from "@/components/Icones";
import { consulta } from "@/db";
import { exigirEditorTic } from "@/lib/sessao";
import { listar, listarAssuntos } from "@/modules/tutoriais/servico";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tutoriais" };

export default async function GerenciarTutoriais({ searchParams }: { searchParams: Promise<{ salvo?: string; excluido?: string }> }) {
  await exigirEditorTic();
  const p = await searchParams;
  const [lista, assuntos] = await Promise.all([listar(consulta, { rascunhos: true }), listarAssuntos(consulta)]);
  return (
    <>
      <TituloGestao titulo="Tutoriais" texto="Cadastre, edite e publique os manuais da TIC, com texto, vídeo do YouTube e PDF.">
        <Link href="/admin/tutoriais/novo" className="botao"><Icone nome="mais" />Novo tutorial</Link>
      </TituloGestao>

      {p.salvo && <p className="aviso aviso-ok" role="status">Tutorial salvo.</p>}
      {p.excluido && <p className="aviso aviso-ok" role="status">Tutorial excluído.</p>}

      <div className="gestao-colunas">
        <section aria-label="Lista de tutoriais">
          {lista.length === 0 ? (
            <div className="vazio">
              <Icone nome="livro" />
              <strong>Nenhum tutorial cadastrado</strong>
              <p><Link href="/admin/tutoriais/novo">Cadastre o primeiro tutorial</Link>.</p>
            </div>
          ) : (
            <div className="tabela-envoltorio">
              <table className="tabela">
                <thead>
                  <tr><th scope="col">Título</th><th scope="col">Assunto</th><th scope="col">Materiais</th><th scope="col">Situação</th><th scope="col"><span className="oculto">Ações</span></th></tr>
                </thead>
                <tbody>
                  {lista.map((t) => (
                    <tr key={t.id}>
                      <td><Link href={`/admin/tutoriais/${t.id}`}>{t.titulo}</Link></td>
                      <td>{t.assunto}</td>
                      <td>
                        <span className="selos">
                          {t.videoId && <span className="selo"><Icone nome="video" />Vídeo</span>}
                          {t.pdfArquivo && <span className="selo"><Icone nome="pdf" />PDF</span>}
                          {!t.videoId && !t.pdfArquivo && <span className="data">Só texto</span>}
                        </span>
                      </td>
                      <td>{t.publicado ? <span className="selo selo-verde">Publicado</span> : <span className="selo">Rascunho</span>}</td>
                      <td className="numero">
                        <Link href={`/tutoriais/${t.slug}`} aria-label={`Ver “${t.titulo}” no portal`} title="Ver no portal"><Icone nome="olho" /></Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="painel">
          <h2>Assuntos</h2>
          <p className="ajuda" style={{ marginTop: 0, marginBottom: ".75rem" }}>Só é possível excluir um assunto sem tutoriais.</p>
          <Assuntos assuntos={assuntos} />
        </section>
      </div>
    </>
  );
}
