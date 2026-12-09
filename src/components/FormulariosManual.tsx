"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { acaoSalvarManual, type Retorno } from "@/modules/manuais/acoes";
import type { Manual } from "@/modules/manuais/servico";
import { prepararPdf } from "./envioDireto";

const inicial: Retorno = {};

/**
 * As categorias já usadas são sugeridas pelo <datalist id="categorias-manuais"> da página de gestão.
 * envioDireto: portal na Vercel; o PDF vai do navegador direto ao Vercel Blob (ver envioDireto.ts).
 */
export function FormularioManual({ manual, envioDireto = false }: { manual?: Manual; envioDireto?: boolean }) {
  const [estado, acao, salvando] = useActionState(acaoSalvarManual, inicial);
  const [subindo, setSubindo] = useState(false);
  const [erroEnvio, setErroEnvio] = useState("");
  const enviando = salvando || subindo;
  const formulario = useRef<HTMLFormElement>(null);
  // Depois de salvar: limpa tudo (ferramenta nova) ou só o arquivo escolhido (edição).
  useEffect(() => {
    if (!estado.ok || !formulario.current) return;
    if (!manual) formulario.current.reset();
    else formulario.current.querySelectorAll<HTMLInputElement>('input[type="file"], input[name="remover"]').forEach((c) => {
      if (c.type === "file") c.value = ""; else c.checked = false;
    });
  }, [estado, manual]);
  return (
    <form ref={formulario} className="formulario" onSubmit={async (e) => {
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
      {manual && <input type="hidden" name="id" value={manual.id} />}
      <div className="campos-duplos">
        <label>Ferramenta<input name="nome" defaultValue={manual?.nome} maxLength={60} required placeholder="Ex.: EOL" /></label>
        <label>Link de acesso<input name="endereco" type="url" inputMode="url" defaultValue={manual?.endereco} maxLength={300} placeholder="https://..." /></label>
      </div>
      <label>
        Categoria (opcional)
        <input name="categoria" defaultValue={manual?.categoria} maxLength={40} list="categorias-manuais" placeholder="Ex.: SEI" />
        <span className="dica-campo">Agrupa a página Manuais. Sem categoria, o item aparece em &quot;Outras ferramentas&quot;.</span>
      </label>
      <label>Descrição (opcional)<input name="descricao" defaultValue={manual?.descricao} maxLength={200} placeholder="Para que serve a ferramenta" /></label>
      <div className="campos-duplos">
        <label>
          {manual?.pdfNome ? "Trocar o PDF explicativo" : "PDF explicativo (opcional)"}
          <input name="pdf" type="file" accept="application/pdf,.pdf" />
          <span className="dica-campo">Até 20 MB. Sem link de acesso, o PDF é obrigatório.{manual?.pdfNome && <> Arquivo atual: <strong>{manual.pdfNome}</strong>.</>}</span>
        </label>
        <label>E-mail de atendimento (opcional)<input name="email" type="email" defaultValue={manual?.email} maxLength={120} /></label>
      </div>
      {manual?.pdfNome && <label className="opcao"><input name="remover" type="checkbox" />Remover o PDF atual</label>}
      <p><button type="submit" disabled={enviando}>{enviando ? "Salvando..." : manual ? "Salvar" : "Adicionar"}</button></p>
      <div role="status">{erroEnvio ? <p className="aviso aviso-erro">{erroEnvio}</p> : estado.erro ?<p className="aviso aviso-erro">{estado.erro}</p> : estado.ok && <p className="aviso aviso-ok">{estado.ok}</p>}</div>
    </form>
  );
}
