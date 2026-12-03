"use client";

import { useActionState, type ReactNode } from "react";
import type { RetornoAcao } from "@/lib/formulario";

type Acao = (estado: RetornoAcao, dados: FormData) => Promise<RetornoAcao>;

/**
 * Formulário curto de uma ação administrativa (aprovar, excluir, ativar...).
 * Envia os campos ocultos, bloqueia os botões durante o envio e mostra erro ou sucesso.
 */
export function FormAcao({ acao, campos, children, className }: {
  acao: Acao;
  campos: Record<string, string | number>;
  children: ReactNode;
  className?: string;
}) {
  const [estado, enviar, enviando] = useActionState(acao, {});
  return (
    <form action={enviar} className={className ? `form-acao ${className}` : "form-acao"}>
      {Object.entries(campos).map(([nome, valor]) => <input key={nome} type="hidden" name={nome} value={valor} />)}
      <fieldset disabled={enviando} aria-busy={enviando}>{children}</fieldset>
      <div role="status" className="form-acao-retorno">
        {estado.erro && <p className="aviso aviso-erro">{estado.erro}</p>}
        {estado.ok && <p className="aviso aviso-ok">{estado.ok}</p>}
      </div>
    </form>
  );
}
