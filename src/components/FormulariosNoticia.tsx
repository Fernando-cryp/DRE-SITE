"use client";

import { startTransition, useActionState, useState } from "react";
import { acaoCriarCategoria, acaoExcluirCategoria, acaoSalvarNoticia, type Retorno } from "@/modules/noticias/acoes";
import { Texto } from "./Texto";
import { useAvisoAoSair } from "./useAvisoAoSair";

const inicial: Retorno = {};
type Item = { id: number; nome: string };
const LIMITE_TITULO = 150;

export function FormularioNoticia({ categorias, hoje, noticia }: {
  categorias: Item[];
  hoje: string;
  noticia?: { id: number; slug: string; titulo: string; categoriaId: number; texto: string; data: string; publicado: boolean; capa: string | null };
}) {
  const [estado, acao, enviando] = useActionState(acaoSalvarNoticia, inicial);
  const [titulo, setTitulo] = useState(noticia?.titulo ?? "");
  const [data, setData] = useState(noticia?.data ?? hoje);
  const [publicado, setPublicado] = useState(noticia?.publicado ?? false);
  const [texto, setTexto] = useState(noticia?.texto ?? "");
  // Qualquer campo alterado (inclusive categoria e imagem) liga o aviso ao sair; salvar com sucesso sai da página.
  const [alterado, setAlterado] = useState(false);
  useAvisoAoSair(alterado && !enviando);
  const situacao = !publicado ? "Rascunho: fica visível só para editores." : data > hoje
    ? "Agendada: aparece para o público automaticamente na data escolhida."
    : "Publicada: visível para todos assim que for salva.";

  return (
    // Enviado por onSubmit para não limpar os campos quando houver erro.
    <form className="formulario" onChange={() => setAlterado(true)} onSubmit={(e) => {
      e.preventDefault();
      const dados = new FormData(e.currentTarget);
      startTransition(() => acao(dados));
    }}>
      {noticia && <input type="hidden" name="id" value={noticia.id} />}
      <label>
        Título
        <input name="titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={LIMITE_TITULO} required aria-describedby="titulo-limite" />
        <span id="titulo-limite" className="dica-campo">{titulo.length} de {LIMITE_TITULO} caracteres</span>
      </label>
      <div className="dupla">
        <label>Categoria
          <select name="categoria" defaultValue={noticia?.categoriaId ?? ""} required>
            <option value="" disabled>Escolha</option>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </label>
        <label>Data de publicação
          <input name="data" type="date" value={data} onChange={(e) => setData(e.target.value)} required />
        </label>
      </div>
      <label>
        Texto da notícia
        <textarea name="texto" rows={16} value={texto} onChange={(e) => setTexto(e.target.value)} required maxLength={50000} />
        <span className="dica-campo">Deixe uma linha em branco entre parágrafos. Comece linhas com “1.” para passos numerados ou com “-” para listas.</span>
      </label>
      <details className="previa">
        <summary>Pré-visualizar o texto</summary>
        {/* Mesmo componente da página pública: o que aparece aqui é o que o leitor verá. */}
        <div className="previa-conteudo">
          <h2 className="previa-titulo">{titulo.trim() || "Sem título"}</h2>
          <div className="texto-corrido">{texto.trim() ? <Texto conteudo={texto} /> : <p className="ajuda">O texto ainda está vazio.</p>}</div>
        </div>
      </details>

      <fieldset className="grupo-campos">
        <legend>Imagem de capa</legend>
        {noticia?.capa && (
          // Prévia direta, sem next/image: a capa de um rascunho só é liberada para quem está logado.
          <img src={`/noticias/${noticia.slug}/capa?v=${noticia.capa.slice(0, 8)}`} alt="Capa atual" className="previa-capa" />
        )}
        <label>
          {noticia?.capa ? "Trocar a imagem" : "Enviar imagem"}
          <input name="capa" type="file" accept="image/jpeg,image/png,image/webp" />
          <span className="dica-campo">JPG, PNG ou WEBP, até 5 MB. Prefira imagens horizontais (16:9).</span>
        </label>
        {noticia?.capa && <label className="opcao"><input name="remover" type="checkbox" />Remover a capa atual</label>}
      </fieldset>

      <fieldset className="grupo-campos">
        <legend>Publicação</legend>
        <label className="opcao">
          <input name="publicado" type="checkbox" checked={publicado} onChange={(e) => setPublicado(e.target.checked)} />
          Publicar esta notícia
        </label>
        <p className={publicado ? "aviso aviso-info" : "aviso"} role="note" style={{ margin: 0 }}>{situacao}</p>
      </fieldset>

      <div role="status">{estado.erro && <p className="aviso aviso-erro">{estado.erro}</p>}</div>
      <button type="submit" disabled={enviando}>{enviando ? "Salvando…" : "Salvar notícia"}</button>
    </form>
  );
}

export function Categorias({ categorias }: { categorias: Item[] }) {
  const [criada, criar, criando] = useActionState(acaoCriarCategoria, inicial);
  const [excluida, excluir, excluindo] = useActionState(acaoExcluirCategoria, inicial);
  return (
    <>
      <ul className="minhas">
        {categorias.map((c) => (
          <li key={c.id} className="linha-assunto">
            <span>{c.nome}</span>
            <form action={excluir}>
              <input type="hidden" name="id" value={c.id} />
              <button type="submit" className="secundario botao-pequeno" disabled={excluindo} aria-label={`Excluir categoria ${c.nome}`}>Excluir</button>
            </form>
          </li>
        ))}
      </ul>
      <form action={criar} className="formulario" style={{ marginTop: "1rem" }}>
        <label>Nova categoria<input name="nome" maxLength={60} required /></label>
        <button type="submit" disabled={criando}>Adicionar</button>
      </form>
      <div role="status">{(criada.erro || excluida.erro) && <p className="aviso aviso-erro">{criada.erro || excluida.erro}</p>}</div>
    </>
  );
}
