import Link from "next/link";
import { notFound } from "next/navigation";
import { FormAcao } from "@/components/FormAcao";
import { FormularioTutorial } from "@/components/FormulariosTutorial";
import { TituloGestao } from "@/components/Gestao";
import { Icone } from "@/components/Icones";
import { consulta } from "@/db";
import { exigirEditorTic } from "@/lib/sessao";
import { acaoExcluir } from "@/modules/tutoriais/acoes";
import { listarAssuntos, porId } from "@/modules/tutoriais/servico";
import { usaBlob } from "@/lib/uploads";

export const metadata = { title: "Editar tutorial" };

export default async function EditarTutorial({ params }: { params: Promise<{ id: string }> }) {
  await exigirEditorTic();
  const tutorial = await porId(consulta, Number((await params).id));
  if (!tutorial) notFound();
  return (
    <>
      <TituloGestao titulo="Editar tutorial" voltar={{ href: "/admin/tutoriais", rotulo: "Tutoriais" }}>
        <Link href={`/tutoriais/${tutorial.slug}`} className="botao botao-claro">
          <Icone nome="olho" />{tutorial.publicado ? "Ver no portal" : "Pré-visualizar"}
        </Link>
      </TituloGestao>
      <div className="painel gestao-formulario">
        <FormularioTutorial assuntos={await listarAssuntos(consulta)} tutorial={tutorial} envioDireto={usaBlob()} />
      </div>
      <details className="cancelar zona-perigo">
        <summary>Excluir este tutorial</summary>
        <p className="ajuda">A exclusão é definitiva e apaga também o PDF anexado.</p>
        <FormAcao acao={acaoExcluir} campos={{ id: tutorial.id }}>
          <button type="submit" className="perigo">Confirmar exclusão definitiva</button>
        </FormAcao>
      </details>
    </>
  );
}
