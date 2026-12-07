import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BotaoImprimir } from "@/components/BotaoImprimir";
import { Icone } from "@/components/Icones";
import { Texto } from "@/components/Texto";
import { Titulo } from "@/components/Titulo";
import { VideoYoutube } from "@/components/VideoYoutube";
import { consulta } from "@/db";
import { usuarioAtual } from "@/lib/sessao";
import { podeEditar, porSlug } from "@/modules/tutoriais/servico";

type Parametros = { params: Promise<{ slug: string }> };

/** Uma consulta por visita, compartilhada entre os metadados e a página. */
const tutorialPublico = cache((slug: string) => porSlug(consulta, slug, false));

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const { slug } = await params;
  const tutorial = await tutorialPublico(slug).catch(() => null);
  // Rascunhos não geram metadados públicos nem são indexados.
  if (!tutorial) return { title: "Tutorial", robots: { index: false } };
  const resumo = tutorial.conteudo.replace(/\s+/g, " ").trim().slice(0, 160);
  const descricao = resumo || `Tutorial de ${tutorial.assunto} da DRE Pirituba/Jaraguá.`;
  const endereco = `/tutoriais/${tutorial.slug}`;
  return {
    title: tutorial.titulo,
    description: descricao,
    alternates: { canonical: endereco },
    openGraph: { type: "article", title: tutorial.titulo, description: descricao, url: endereco, section: tutorial.assunto },
  };
}

export default async function PaginaTutorial({ params }: Parametros) {
  const { slug } = await params;
  const editor = podeEditar(await usuarioAtual());
  const tutorial = editor ? await porSlug(consulta, slug, true) : await tutorialPublico(slug);
  if (!tutorial) notFound();
  const pdf = `/tutoriais/${tutorial.slug}/pdf`;
  const doAssunto = `/tutoriais?assunto=${tutorial.assuntoId}`;
  const temTexto = tutorial.conteudo.trim() !== "";
  return (
    <>
      <Titulo
        titulo={tutorial.titulo}
        trilha={[{ href: "/tutoriais", rotulo: "Tutoriais" }, { href: doAssunto, rotulo: tutorial.assunto }]}
      >
        <p className="selos tutorial-selos">
          <Link href={doAssunto} className="selo selo-azul">{tutorial.assunto}</Link>
          {tutorial.videoId && <span className="selo"><Icone nome="video" />Vídeo</span>}
          {tutorial.pdfArquivo && <span className="selo"><Icone nome="pdf" />PDF</span>}
        </p>
      </Titulo>
      {/* Mesmo alinhamento das outras páginas internas; a coluna estreita facilita a leitura. */}
      <article className="faixa secao">
        <div className="leitura">
          {!tutorial.publicado && <p className="aviso">Rascunho: somente editores conseguem ver.</p>}
          {tutorial.videoId && (
            <>
              <VideoYoutube id={tutorial.videoId} titulo={tutorial.titulo} />
              <p className="ajuda">O vídeo toca aqui mesmo. Se não abrir na sua rede, <a href={`https://www.youtube.com/watch?v=${tutorial.videoId}`} target="_blank" rel="noreferrer" className="link-externo">assista no YouTube<Icone nome="externo" /></a></p>
            </>
          )}
          {temTexto && <Texto conteudo={tutorial.conteudo} />}
          {!temTexto && tutorial.pdfArquivo && <p>O passo a passo está no manual em PDF.</p>}
          {tutorial.pdfArquivo && (
            <p className="manual">
              <a href={pdf} target="_blank" rel="noreferrer" className="botao"><Icone nome="pdf" />Abrir o manual em PDF</a>
              <a href={`${pdf}?baixar=1`} className="botao botao-claro"><Icone nome="baixar" />Baixar PDF</a>
            </p>
          )}
          <p className="acoes-editor">
            {editor && <Link href={`/admin/tutoriais/${tutorial.id}`} className="botao botao-claro"><Icone nome="editar" />Editar</Link>}
            {temTexto && <BotaoImprimir />}
            <Link href="/tutoriais" className="voltar">Todos os tutoriais</Link>
          </p>
        </div>
      </article>
    </>
  );
}
