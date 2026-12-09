import { FormularioTutorial } from "@/components/FormulariosTutorial";
import { TituloGestao } from "@/components/Gestao";
import { consulta } from "@/db";
import { exigirEditorTic } from "@/lib/sessao";
import { listarAssuntos } from "@/modules/tutoriais/servico";
import { usaBlob } from "@/lib/uploads";

export const metadata = { title: "Novo tutorial" };

export default async function NovoTutorial() {
  await exigirEditorTic();
  return (
    <>
      <TituloGestao titulo="Novo tutorial" voltar={{ href: "/admin/tutoriais", rotulo: "Tutoriais" }} />
      <div className="painel gestao-formulario">
        <FormularioTutorial assuntos={await listarAssuntos(consulta)} envioDireto={usaBlob()} />
      </div>
    </>
  );
}
