import { FormularioNoticia } from "@/components/FormulariosNoticia";
import { TituloGestao } from "@/components/Gestao";
import { consulta } from "@/db";
import { exigirEditorNoticias } from "@/lib/sessao";
import { hoje } from "@/modules/auditorio/calendario";
import { listarCategorias } from "@/modules/noticias/servico";

export const metadata = { title: "Nova notícia" };

export default async function NovaNoticia() {
  await exigirEditorNoticias();
  return (
    <>
      <TituloGestao titulo="Nova notícia" voltar={{ href: "/admin/noticias", rotulo: "Notícias" }} />
      <div className="painel gestao-formulario">
        <FormularioNoticia categorias={await listarCategorias(consulta)} hoje={hoje()} />
      </div>
    </>
  );
}
