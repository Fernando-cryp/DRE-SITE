import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BotaoImprimir } from "@/components/BotaoImprimir";
import { Compartilhar } from "@/components/Compartilhar";
import { Icone } from "@/components/Icones";
import { CapaNoticia, dataDaNoticia, enderecoDaCapa, enderecoDaNoticia, LinhaNoticia } from "@/components/Noticia";
import { Texto } from "@/components/Texto";
import { Titulo } from "@/components/Titulo";
import { consulta } from "@/db";
import { config } from "@/lib/config";
import { jsonLd } from "@/lib/dados-estruturados";
import { instituicao } from "@/lib/instituicao";
import { usuarioAtual } from "@/lib/sessao";
import { podePublicar, porSlug, relacionadas, resumo, situacao } from "@/modules/noticias/servico";

type Parametros = { params: Promise<{ slug: string }> };

const noticiaPublica = cache((slug: string) => porSlug(consulta, slug, false));

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const noticia = await noticiaPublica((await params).slug).catch(() => null);
  // Rascunhos e agendadas não geram metadados públicos nem são indexados.
  if (!noticia) return { title: "Notícia", robots: { index: false } };
  const descricao = resumo(noticia.texto, 160);
  const capa = enderecoDaCapa(noticia);
  return {
    title: noticia.titulo,
    description: descricao,
    alternates: { canonical: enderecoDaNoticia(noticia) },
    openGraph: {
      type: "article", title: noticia.titulo, description: descricao, url: enderecoDaNoticia(noticia),
      publishedTime: noticia.data, modifiedTime: noticia.atualizadoEm, section: noticia.categoria,
      images: capa ? [{ url: capa }] : undefined,
    },
    twitter: { card: capa ? "summary_large_image" : "summary", title: noticia.titulo, description: descricao },
  };
}

const avisos = {
  rascunho: "Rascunho: somente editores conseguem ver esta notícia.",
  agendada: "Agendada: aparece para o público na data de publicação.",
} as const;

export default async function PaginaNoticia({ params }: Parametros) {
  const { slug } = await params;
  const editor = podePublicar(await usuarioAtual());
  const noticia = editor ? await porSlug(consulta, slug, true) : await noticiaPublica(slug);
  if (!noticia) notFound();
  const estado = situacao(noticia);
  const outras = await relacionadas(consulta, noticia);
  const endereco = `${config().url}${enderecoDaNoticia(noticia)}`;
  const capa = enderecoDaCapa(noticia);
  // Dados estruturados só para notícias públicas (rascunhos e agendadas não são indexados).
  const artigo = estado === "publicada" && {
    "@type": "NewsArticle",
    headline: noticia.titulo,
    datePublished: noticia.data,
    dateModified: noticia.atualizadoEm,
    articleSection: noticia.categoria,
    mainEntityOfPage: endereco,
    ...(capa && { image: [`${config().url}${capa}`] }),
    publisher: { "@type": "GovernmentOrganization", name: instituicao.nome },
  };

  return (
    <>
      {artigo && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(artigo) }} />}
      <article>
        <Titulo titulo={noticia.titulo} trilha={[{ href: "/noticias", rotulo: "Notícias" }, { href: `/noticias?categoria=${noticia.categoriaId}`, rotulo: noticia.categoria }]}>
          <p className="artigo-meta">
            <Link href={`/noticias?categoria=${noticia.categoriaId}`} className="categoria">{noticia.categoria}</Link>
            <span>Publicada em <time dateTime={noticia.data}>{dataDaNoticia(noticia.data)}</time></span>
          </p>
        </Titulo>
        <div className="faixa secao">
          <div className="leitura">
            {estado !== "publicada" && <p className="aviso" role="note">{avisos[estado]}</p>}
            {noticia.capa && (
              <div className="artigo-capa"><CapaNoticia noticia={noticia} sizes="(max-width: 46rem) 100vw, 736px" prioridade /></div>
            )}
            <div className="texto-corrido"><Texto conteudo={noticia.texto} /></div>
            <footer className="artigo-rodape">
              {estado === "publicada" ? <Compartilhar url={endereco} titulo={noticia.titulo} /> : <span />}
              <div className="acoes-editor">
                {editor && <Link href={`/admin/noticias/${noticia.id}`} className="botao botao-claro"><Icone nome="editar" />Editar</Link>}
                <BotaoImprimir />
                <Link href="/noticias" className="voltar">Todas as notícias</Link>
              </div>
            </footer>
          </div>
        </div>
      </article>

      {outras.length > 0 && (
        <section className="faixa secao relacionadas" aria-labelledby="relacionadas">
          <div className="secao-cabeca">
            <h2 id="relacionadas">Mais notícias de {noticia.categoria}</h2>
            <Link href={`/noticias?categoria=${noticia.categoriaId}`}>Ver todas</Link>
          </div>
          <ul className="noticias">{outras.map((n) => <li key={n.id}><LinhaNoticia noticia={n} /></li>)}</ul>
        </section>
      )}
    </>
  );
}
