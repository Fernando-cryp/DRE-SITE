import Image from "next/image";
import Link from "next/link";
import { porExtenso } from "@/modules/auditorio/calendario";
import { resumo, type Noticia } from "@/modules/noticias/servico";

export const dataDaNoticia = (data: string) => porExtenso(data, { day: "2-digit", month: "long", year: "numeric" });
export const enderecoDaNoticia = (n: Pick<Noticia, "slug">) => `/noticias/${n.slug}`;
export const enderecoDaCapa = (n: Pick<Noticia, "slug" | "capa">) => (n.capa ? `/noticias/${n.slug}/capa?v=${n.capa.slice(0, 8)}` : null);

/**
 * Imagem de capa otimizada (tamanho e formato ajustados ao aparelho).
 * Rascunhos e agendadas não são otimizadas: só editores conseguem ler o arquivo.
 */
export function CapaNoticia({ noticia, sizes, prioridade = false }: { noticia: Noticia; sizes: string; prioridade?: boolean }) {
  const src = enderecoDaCapa(noticia);
  if (!src) return null;
  return <Image src={src} alt="" fill sizes={sizes} className="imagem-capa" priority={prioridade} unoptimized={!noticia.visivel} />;
}

/** Dia e mês abreviado para a coluna de data das listas ("03", "dez"). */
export function blocoDaData(data: string) {
  return { dia: data.slice(8, 10), mes: porExtenso(data, { month: "short" }).replace(".", "") };
}

const Categoria = ({ noticia }: { noticia: Noticia }) => (
  <Link href={`/noticias?categoria=${noticia.categoriaId}`} className="categoria">{noticia.categoria}</Link>
);

/** Notícia principal: a mais recente publicada, com a capa (se houver) e o resumo maior. */
export function DestaqueNoticia({ noticia, nivel = "h2" }: { noticia: Noticia; nivel?: "h2" | "h3" }) {
  const Titulo = nivel;
  return (
    <article className="destaque">
      {noticia.capa && (
        <div className="destaque-midia">
          <CapaNoticia noticia={noticia} sizes="(max-width: 64rem) 100vw, 760px" prioridade />
        </div>
      )}
      <Categoria noticia={noticia} />
      <Titulo><Link href={enderecoDaNoticia(noticia)}>{noticia.titulo}</Link></Titulo>
      <p>{resumo(noticia.texto, 220)}</p>
      <p className="destaque-data">Publicada em <time dateTime={noticia.data}>{dataDaNoticia(noticia.data)}</time></p>
    </article>
  );
}

/** Linha das listas de notícias: a data numa coluna própria, porque ela informa a ordem. */
export function LinhaNoticia({ noticia, nivel = "h3" }: { noticia: Noticia; nivel?: "h2" | "h3" }) {
  const Titulo = nivel;
  const { dia, mes } = blocoDaData(noticia.data);
  return (
    <article className="linha-noticia">
      <time dateTime={noticia.data} className="data-bloco">
        <strong aria-hidden="true">{dia}</strong><span aria-hidden="true">{mes}</span>
        <span className="oculto">{dataDaNoticia(noticia.data)}</span>
      </time>
      <div>
        <Categoria noticia={noticia} />
        <Titulo><Link href={enderecoDaNoticia(noticia)}>{noticia.titulo}</Link></Titulo>
        <p>{resumo(noticia.texto)}</p>
      </div>
      {noticia.capa && (
        <div className="linha-noticia-midia"><CapaNoticia noticia={noticia} sizes="(max-width: 40rem) 30vw, 160px" /></div>
      )}
    </article>
  );
}
