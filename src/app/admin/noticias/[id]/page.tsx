import Link from "next/link";
import { notFound } from "next/navigation";
import { FormAcao } from "@/components/FormAcao";
import { FormularioNoticia } from "@/components/FormulariosNoticia";
import { TituloGestao } from "@/components/Gestao";
import { Icone } from "@/components/Icones";
import { enderecoDaNoticia } from "@/components/Noticia";
import { consulta } from "@/db";
import { exigirEditorNoticias } from "@/lib/sessao";
import { hoje } from "@/modules/auditorio/calendario";
import { acaoExcluirNoticia } from "@/modules/noticias/acoes";
import { listarCategorias, porId, situacao } from "@/modules/noticias/servico";

export const metadata = { title: "Editar notícia" };

export default async function EditarNoticia({ params }: { params: Promise<{ id: string }> }) {
  await exigirEditorNoticias();
  const noticia = await porId(consulta, Number((await params).id));
  if (!noticia) notFound();
  const estado = situacao(noticia);
  return (
    <>
      <TituloGestao titulo="Editar notícia" voltar={{ href: "/admin/noticias", rotulo: "Notícias" }}>
        <Link href={enderecoDaNoticia(noticia)} className="botao botao-claro">
          <Icone nome="olho" />{estado === "publicada" ? "Ver no portal" : "Pré-visualizar"}
        </Link>
      </TituloGestao>
      <div className="painel gestao-formulario">
        <FormularioNoticia categorias={await listarCategorias(consulta)} hoje={hoje()} noticia={noticia} />
      </div>
      <details className="cancelar zona-perigo">
        <summary>Excluir esta notícia</summary>
        <p className="ajuda">A exclusão é definitiva e apaga também a imagem de capa.</p>
        <FormAcao acao={acaoExcluirNoticia} campos={{ id: noticia.id }}>
          <button type="submit" className="perigo">Confirmar exclusão definitiva</button>
        </FormAcao>
      </details>
    </>
  );
}
