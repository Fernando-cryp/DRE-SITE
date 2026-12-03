import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BotaoImprimir } from "@/components/BotaoImprimir";
import { Compartilhar } from "@/components/Compartilhar";
import { Icone } from "@/components/Icones";
import { CapaNoticia, CartaoNoticia, dataDaNoticia, enderecoDaCapa, enderecoDaNoticia } from "@/components/Noticia";
import { Texto } from "@/components/Texto";
import { Trilha } from "@/components/Titulo";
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
      <article className="faixa secao">
        <div className="artigo">
          <Trilha passos={[{ href: "/noticias", rotulo: "Notícias" }, { href: `/noticias?categoria=${noticia.categoriaId}`, rotulo: noticia.categoria }]} />
          {estado !== "publicada" && <p className="aviso" role="note">{avisos[estado]}</p>}
          <header className="artigo-cabeca">
            <Link href={`/noticias?categoria=${noticia.categoriaId}`} className="etiqueta">{noticia.categoria}</Link>
            <h1>{noticia.titulo}</h1>
            <p className="meta">
              <Icone nome="calendario" />
              <span>Publicada em <time dateTime={noticia.data}>{dataDaNoticia(noticia.data)}</time></span>
            </p>
          </header>
        </div>
        {noticia.capa && (
          <div className="artigo-largo">
            <div className="artigo-capa"><CapaNoticia noticia={noticia} sizes="(max-width: 58rem) 100vw, 928px" prioridade /></div>
          </div>
        )}
        <div className="artigo">
          <div className="texto-corrido"><Texto conteudo={noticia.texto} /></div>
          <footer className="artigo-rodape">
            {estado === "publicada" ? <Compartilhar url={endereco} titulo={noticia.titulo} /> : <span />}
            <div className="acoes-editor" style={{ margin: 0 }}>
              {editor && <Link href={`/admin/noticias/${noticia.id}`} className="botao botao-claro"><Icone nome="editar" />Editar</Link>}
              <BotaoImprimir />
              <Link href="/noticias" className="voltar"><Icone nome="seta" />Todas as notícias</Link>
            </div>
          </footer>
        </div>
      </article>

      {outras.length > 0 && (
        <section className="secao secao-superficie" aria-labelledby="relacionadas">
          <div className="faixa">
            <div className="secao-cabeca">
              <h2 id="relacionadas">Mais notícias de {noticia.categoria}</h2>
              <Link href={`/noticias?categoria=${noticia.categoriaId}`} className="link-seta">Ver todas<Icone nome="seta" /></Link>
            </div>
            <div className="grade-noticias">{outras.map((n) => <CartaoNoticia key={n.id} noticia={n} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}
