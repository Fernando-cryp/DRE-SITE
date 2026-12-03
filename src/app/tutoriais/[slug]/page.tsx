import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Icone } from "@/components/Icones";
import { Texto } from "@/components/Texto";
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
  return (
    <article className="faixa leitura secao">
      <nav aria-label="Você está em" className="trilha">
        <ol>
          <li><Link href="/">Início</Link></li>
          <li><Link href="/tutoriais">Tutoriais</Link></li>
          <li><Link href={`/tutoriais?assunto=${tutorial.assuntoId}`}>{tutorial.assunto}</Link></li>
        </ol>
      </nav>
      <h1>{tutorial.titulo}</h1>
      <p className="categoria">{tutorial.assunto}</p>
      {!tutorial.publicado && <p className="aviso">Rascunho: somente editores conseguem ver.</p>}
      {tutorial.videoId && (
        <>
          <iframe
            className="video"
            src={`https://www.youtube-nocookie.com/embed/${tutorial.videoId}`}
            title={`Vídeo: ${tutorial.titulo}`}
            allow="encrypted-media; picture-in-picture; fullscreen"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
          />
          <p><a href={`https://www.youtube.com/watch?v=${tutorial.videoId}`} target="_blank" rel="noreferrer" className="voltar">Assistir no YouTube<Icone nome="externo" /></a></p>
        </>
      )}
      <Texto conteudo={tutorial.conteudo} />
      {tutorial.pdfArquivo && (
        <p className="manual">
          <a href={pdf} target="_blank" rel="noreferrer" className="botao"><Icone nome="pdf" />Abrir o manual em PDF</a>
          <a href={`${pdf}?baixar=1`} className="botao botao-claro"><Icone nome="baixar" />Baixar PDF</a>
        </p>
      )}
      {editor && <p><Link href={`/admin/tutoriais/${tutorial.id}`}>Editar este tutorial</Link></p>}
      <p><Link href="/tutoriais" className="voltar"><Icone nome="seta" />Todos os tutoriais</Link></p>
    </article>
  );
}
