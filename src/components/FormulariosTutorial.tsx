"use client";

import { startTransition, useActionState, useState } from "react";
import { acaoCriarAssunto, acaoExcluirAssunto, acaoSalvar, type Retorno } from "@/modules/tutoriais/acoes";
import { prepararPdf } from "./envioDireto";

const inicial: Retorno = {};
type Item = { id: number; nome: string };

/** envioDireto: portal na Vercel; o PDF vai do navegador direto ao Vercel Blob (ver envioDireto.ts). */
export function FormularioTutorial({ assuntos, tutorial, envioDireto = false }: {
  assuntos: Item[];
  envioDireto?: boolean;
  tutorial?: { id: number; titulo: string; assuntoId: number; conteudo: string; publicado: boolean; pdfNome: string | null; videoId: string | null };
}) {
  const [estado, acao, salvando] = useActionState(acaoSalvar, inicial);
  const [subindo, setSubindo] = useState(false);
  const [erroEnvio, setErroEnvio] = useState("");
  const enviando = salvando || subindo;
  return (
    // Enviado por onSubmit para não limpar os campos quando houver erro.
    <form className="formulario" onSubmit={async (e) => {
      e.preventDefault();
      const dados = new FormData(e.currentTarget);
      setErroEnvio("");
      setSubindo(true);
      try {
        await prepararPdf(dados, envioDireto);
      } catch (erro) {
        setErroEnvio(erro instanceof Error && erro.message.includes("20 MB") ? erro.message : "Não foi possível enviar o PDF. Tente novamente.");
        return;
      } finally {
        setSubindo(false);
      }
      startTransition(() => acao(dados));
    }}>
      {tutorial && <input type="hidden" name="id" value={tutorial.id} />}
      <label>Título<input name="titulo" defaultValue={tutorial?.titulo} maxLength={150} required /></label>
      <label>Assunto
        <select name="assunto" defaultValue={tutorial?.assuntoId ?? ""} required>
          <option value="" disabled>Escolha</option>
          {assuntos.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
        </select>
      </label>
      <label>
        Texto do tutorial (opcional)
        <textarea name="conteudo" rows={14} defaultValue={tutorial?.conteudo} maxLength={50000} />
        <span className="dica-campo">Deixe uma linha em branco entre parágrafos. Comece as linhas com “1.” para passos numerados ou com “-” para listas.</span>
      </label>

      <fieldset className="grupo-campos">
        <legend>Materiais de apoio</legend>
        <label>
          Vídeo do YouTube (opcional)
          <input name="video" type="text" inputMode="url" placeholder="https://www.youtube.com/watch?v=..." defaultValue={tutorial?.videoId ? `https://youtu.be/${tutorial.videoId}` : ""} />
        </label>
        <label>
          {tutorial?.pdfNome ? "Trocar o manual em PDF" : "Manual em PDF (opcional)"}
          <input name="pdf" type="file" accept="application/pdf,.pdf" />
          <span className="dica-campo">Até 20 MB.{tutorial?.pdfNome && <> Arquivo atual: <strong>{tutorial.pdfNome}</strong>.</>}</span>
        </label>
        {tutorial?.pdfNome && <label className="opcao"><input name="remover" type="checkbox" />Remover o PDF atual</label>}
      </fieldset>

      <fieldset className="grupo-campos">
        <legend>Publicação</legend>
        <label className="opcao"><input name="publicado" type="checkbox" defaultChecked={tutorial?.publicado} />Publicado (visível para todos)</label>
      </fieldset>

      <div role="status">{(erroEnvio || estado.erro) && <p className="aviso aviso-erro">{erroEnvio || estado.erro}</p>}</div>
      <button type="submit" disabled={enviando}>{enviando ? "Salvando…" : "Salvar tutorial"}</button>
    </form>
  );
}

export function Assuntos({ assuntos }: { assuntos: Item[] }) {
  const [criado, criar, criando] = useActionState(acaoCriarAssunto, inicial);
  const [excluido, excluir, excluindo] = useActionState(acaoExcluirAssunto, inicial);
  return (
    <>
      <ul className="minhas">
        {assuntos.map((a) => (
          <li key={a.id} className="linha-assunto">
            <span>{a.nome}</span>
            <form action={excluir}>
              <input type="hidden" name="id" value={a.id} />
              <button type="submit" className="secundario botao-pequeno" disabled={excluindo} aria-label={`Excluir assunto ${a.nome}`}>Excluir</button>
            </form>
          </li>
        ))}
      </ul>
      <form action={criar} className="formulario" style={{ marginTop: "1rem" }}>
        <label>Novo assunto<input name="nome" maxLength={60} required /></label>
        <button type="submit" disabled={criando}>Adicionar</button>
      </form>
      <div role="status">{(criado.erro || excluido.erro) && <p className="aviso aviso-erro">{criado.erro || excluido.erro}</p>}</div>
    </>
  );
}
