import type { Metadata } from "next";
import Link from "next/link";
import { AcoesEditor } from "@/components/AcoesEditor";
import { CampoBusca } from "@/components/CampoBusca";
import { Icone } from "@/components/Icones";
import { Titulo } from "@/components/Titulo";
import { consulta } from "@/db";
import { usuarioAtual } from "@/lib/sessao";
import { procurar } from "@/lib/busca";
import { camposDoManual } from "@/modules/busca/servico";
import { listar, porCategoria, tipoDeArquivo, type Manual } from "@/modules/manuais/servico";
import { SOBRE_CATEGORIA, type SobreCategoria } from "@/modules/manuais/sobre";
// Manuais, ramais e tutoriais são editados pelo mesmo papel (administrador ou editor TIC).
import { podeEditar } from "@/modules/tutoriais/servico";

export const dynamic = "force-dynamic";

type Busca = { q?: string; categoria?: string };

export async function generateMetadata({ searchParams }: { searchParams: Promise<Busca> }): Promise<Metadata> {
  const { q, categoria } = await searchParams;
  return {
    title: "Manuais",
    description: "Manuais e links de acesso às ferramentas usadas na DRE Pirituba/Jaraguá, como EOL, SEI e SIG Escola.",
    alternates: { canonical: "/manuais" },
    // Buscas e filtros não são indexados como páginas próprias.
    robots: q || categoria ? { index: false, follow: true } : undefined,
  };
}

const endereco = (p: Busca) => `/manuais${p.categoria || p.q ? `?${new URLSearchParams(Object.entries(p).filter(([, v]) => v) as [string, string][])}` : ""}`;

export default async function Manuais({ searchParams }: { searchParams: Promise<Busca> }) {
  const parametros = await searchParams;
  const busca = String(parametros.q ?? "").trim().slice(0, 100);
  const usuario = await usuarioAtual();
  let lista: Manual[] | null;
  try {
    lista = await listar(consulta);
  } catch (erro) {
    console.error("Manuais: falha ao consultar o banco:", erro);
    lista = null;
  }
  const todos = porCategoria(lista ?? []);
  const categoria = todos.find((g) => g.categoria === parametros.categoria)?.categoria;
  // Com busca, a lista vem do mais relevante para o menos: as categorias aparecem na ordem do melhor item de cada uma.
  const filtrados = busca ? procurar(lista ?? [], camposDoManual, busca).map((r) => r.item) : lista ?? [];
  const grupos = porCategoria(filtrados).filter((g) => !categoria || g.categoria === categoria);

  return (
    <>
      <Titulo
        titulo="Manuais"
        texto="Manuais das ferramentas usadas na DRE, organizados por sistema. Os PDFs abrem aqui mesmo; os links, em uma nova aba."
        acao={<>
          <p><strong>Precisa de ajuda com uma ferramenta?</strong> Veja o manual ou fale com a equipe de TIC.</p>
          <Link href="/suporte" className="botao"><Icone nome="ajuda" />Central de suporte</Link>
        </>}
      />
      <div className="faixa secao colunas">
        <aside className="navegacao-lateral">
          <form action="/manuais" className="busca" role="search">
            {categoria && <input type="hidden" name="categoria" value={categoria} />}
            <label htmlFor="q" className="oculto">Buscar manual</label>
            <div className="busca-campo">
              <CampoBusca key={busca} id="q" valor={busca} placeholder="Buscar manual" em="manuais" />
              <button type="submit"><Icone nome="lupa" /><span className="oculto">Buscar</span></button>
            </div>
          </form>
          {todos.length > 1 && (
            <nav aria-labelledby="titulo-categorias">
              <h2 id="titulo-categorias">Categorias</h2>
              <Link href={endereco({ q: busca })} aria-current={!categoria ? "true" : undefined}>Todas as categorias</Link>
              {todos.map((g) => (
                <Link key={g.categoria} href={endereco({ categoria: g.categoria, q: busca })} aria-current={categoria === g.categoria ? "true" : undefined}>
                  {g.categoria} <span className="contagem">({g.itens.length})</span>
                </Link>
              ))}
            </nav>
          )}
        </aside>
        <div>
          {podeEditar(usuario) && <AcoesEditor gerenciar={{ href: "/admin/manuais", rotulo: "Gerenciar manuais" }} />}
          {lista === null ? (
            <div className="vazio"><Icone nome="alerta" /><p>Não foi possível carregar a lista agora. Tente novamente em instantes.</p></div>
          ) : lista.length === 0 ? (
            <div className="vazio"><Icone nome="janela" /><p>Nenhum manual cadastrado ainda.</p></div>
          ) : grupos.length === 0 ? (
            <div className="vazio"><Icone nome="lupa" /><p>Nada encontrado. Tente outra palavra ou <Link href="/manuais">veja todos os manuais</Link>.</p></div>
          ) : (
            grupos.map((g) => (
              <section key={g.categoria} className="grupo">
                <h2>{g.categoria}</h2>
                {/* Na busca, só a lista: a apresentação da categoria aparece ao navegar. */}
                {!busca && SOBRE_CATEGORIA[g.categoria] && <Sobre s={SOBRE_CATEGORIA[g.categoria]} />}
                <ul className="linhas manuais">
                  {g.itens.map((m) => <ItemManual key={m.id} m={m} />)}
                </ul>
              </section>
            ))
          )}
          {lista && lista.length > 0 && (
            <p className="nota-fonte">
              Os manuais são materiais da Secretaria Municipal de Educação e de outros órgãos públicos.
              Parte deles foi reunida a partir da <a href="https://dresaomiguel.com.br/wiki/" target="_blank" rel="noopener noreferrer">wiki da DRE São Miguel<span className="oculto"> (abre em nova aba)</span></a>.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

function Sobre({ s }: { s: SobreCategoria }) {
  return (
    <div className="sobre-categoria">
      <h3>{s.titulo}</h3>
      <p>{s.texto}</p>
      <h4>Em resumo</h4>
      <dl>
        {s.resumo.map((r) => (
          <div key={r.rotulo}><dt>{r.rotulo}</dt><dd>{r.texto}</dd></div>
        ))}
      </dl>
      {s.dica && <p className="sobre-dica">{s.dica.texto} <Link href={s.dica.link}>{s.dica.rotulo}</Link>.</p>}
    </div>
  );
}

function ItemManual({ m }: { m: Manual }) {
  const arquivo = m.endereco ? tipoDeArquivo(m.endereco) : null;
  return (
    <li className="manual-item" id={`manual-${m.id}`}>
      <div>
        <h3 className="linha-titulo">{m.nome}</h3>
        {m.descricao && <p>{m.descricao}</p>}
        {m.email && <p className="manual-email"><Icone nome="envelope" />Atendimento: <a href={`mailto:${m.email}`}>{m.email}</a></p>}
      </div>
      <p className="manual-acoes">
        {m.endereco && (arquivo ? (
          <a href={m.endereco} className="botao botao-claro">
            <Icone nome="baixar" />Baixar {arquivo}<span className="oculto"> de {m.nome}</span>
          </a>
        ) : (
          <a href={m.endereco} target="_blank" rel="noopener noreferrer" className="botao">
            Acessar<span className="oculto"> {m.nome}</span><Icone nome="externo" /><span className="oculto"> (abre em nova aba)</span>
          </a>
        ))}
        {m.pdfArquivo && (
          <>
            <a href={`/manuais/${m.id}/pdf`} target="_blank" rel="noreferrer" className="botao botao-claro">
              <Icone nome="pdf" />Ver PDF<span className="oculto"> de {m.nome} (abre em nova aba)</span>
            </a>
            <a href={`/manuais/${m.id}/pdf?baixar=1`} className="botao botao-claro">
              <Icone nome="baixar" />Baixar<span className="oculto"> o PDF de {m.nome}</span>
            </a>
          </>
        )}
      </p>
    </li>
  );
}
