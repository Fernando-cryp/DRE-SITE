"use client";

import { startTransition, useActionState, useRef, useEffect } from "react";
import { acaoSalvarRamal, type Retorno } from "@/modules/ramais/acoes";

const inicial: Retorno = {};

export function FormularioRamal({ ramal }: { ramal?: { id: number; setor: string; numeros: string } }) {
  const [estado, acao, enviando] = useActionState(acaoSalvarRamal, inicial);
  const formulario = useRef<HTMLFormElement>(null);
  // Limpa os campos só depois de incluir um setor novo com sucesso.
  useEffect(() => { if (estado.ok && !ramal) formulario.current?.reset(); }, [estado, ramal]);
  return (
    <form ref={formulario} className="formulario linha-ramal" onSubmit={(e) => {
      e.preventDefault();
      const dados = new FormData(e.currentTarget);
      startTransition(() => acao(dados));
    }}>
      {ramal && <input type="hidden" name="id" value={ramal.id} />}
      <label>Setor<input name="setor" defaultValue={ramal?.setor} maxLength={80} required /></label>
      <label>Ramais (separados por vírgula)<input name="numeros" inputMode="text" defaultValue={ramal?.numeros} maxLength={140} required /></label>
      <button type="submit" disabled={enviando}>{enviando ? "Salvando..." : ramal ? "Salvar" : "Adicionar"}</button>
      <div role="status">{estado.erro ? <p className="aviso aviso-erro">{estado.erro}</p> : estado.ok && <p className="aviso aviso-ok">{estado.ok}</p>}</div>
    </form>
  );
}
