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

export function Meta({ noticia }: { noticia: Noticia }) {
  return (
    <p className="meta">
      <Link href={`/noticias?categoria=${noticia.categoriaId}`} className="etiqueta">{noticia.categoria}</Link>
      <time dateTime={noticia.data} className="data">{dataDaNoticia(noticia.data)}</time>
    </p>
  );
}

/** Notícia principal: a mais recente publicada. */
export function DestaqueNoticia({ noticia, nivel = "h2" }: { noticia: Noticia; nivel?: "h2" | "h3" }) {
  const Titulo = nivel;
  return (
    <article className={noticia.capa ? "destaque" : "destaque destaque-sem-imagem"}>
      {noticia.capa && (
        <div className="destaque-midia">
          <CapaNoticia noticia={noticia} sizes="(max-width: 64rem) 100vw, 760px" prioridade />
        </div>
      )}
      <div className="destaque-corpo">
        <Meta noticia={noticia} />
        <Titulo><Link href={enderecoDaNoticia(noticia)} className="cobrir">{noticia.titulo}</Link></Titulo>
        <p>{resumo(noticia.texto, 220)}</p>
      </div>
    </article>
  );
}

export function CartaoNoticia({ noticia }: { noticia: Noticia }) {
  return (
    <article className="cartao-noticia">
      {noticia.capa && (
        <div className="cartao-midia">
          <CapaNoticia noticia={noticia} sizes="(max-width: 40rem) 100vw, (max-width: 64rem) 50vw, 400px" />
        </div>
      )}
      <div className="cartao-corpo">
        <Meta noticia={noticia} />
        <h3><Link href={enderecoDaNoticia(noticia)} className="cobrir">{noticia.titulo}</Link></h3>
        <p className="resumo">{resumo(noticia.texto)}</p>
      </div>
    </article>
  );
}

/** Linha compacta para listas laterais. */
export function ItemNoticia({ noticia }: { noticia: Noticia }) {
  return (
    <article className="ultima">
      <div>
        <Meta noticia={noticia} />
        <h3><Link href={enderecoDaNoticia(noticia)} className="cobrir">{noticia.titulo}</Link></h3>
      </div>
      {noticia.capa && (
        <div className="ultima-midia"><CapaNoticia noticia={noticia} sizes="120px" /></div>
      )}
    </article>
  );
}
