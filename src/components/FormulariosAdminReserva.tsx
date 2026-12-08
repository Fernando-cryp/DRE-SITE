"use client";

import { useActionState } from "react";
import { acaoCancelarReserva, acaoDecidir, acaoExcluirReserva, type Retorno } from "@/modules/auditorio/acoes";

const inicial: Retorno = {};

export function Decidir({ id }: { id: number }) {
  const [estado, acao, enviando] = useActionState(acaoDecidir, inicial);
  return (
    <form action={acao} className="acoes-editor">
      <input type="hidden" name="id" value={id} />
      <button type="submit" name="decisao" value="aprovar" disabled={enviando}>Aprovar</button>
      <button type="submit" name="decisao" value="recusar" className="secundario" disabled={enviando}>Recusar</button>
      <div role="status">{estado.erro && <p className="aviso aviso-erro">{estado.erro}</p>}</div>
    </form>
  );
}

export function CancelarReserva({ id }: { id: number }) {
  const [estado, acao, enviando] = useActionState(acaoCancelarReserva, inicial);
  return (
    <details className="cancelar">
      <summary>Cancelar reserva</summary>
      <form action={acao}>
        <input type="hidden" name="id" value={id} />
        <button type="submit" className="secundario" disabled={enviando}>Confirmar cancelamento</button>
        <div role="status">{estado.erro && <p className="aviso aviso-erro">{estado.erro}</p>}</div>
      </form>
    </details>
  );
}

/** Exclusão manual, para qualquer reserva (passada, de hoje ou futura). Pede confirmação antes. */
export function ExcluirReserva({ id, quando }: { id: number; quando: string }) {
  const [estado, acao, enviando] = useActionState(acaoExcluirReserva, inicial);
  return (
    <details className="cancelar">
      <summary>Excluir reserva</summary>
      <form action={acao}>
        <input type="hidden" name="id" value={id} />
        <p className="ajuda" style={{ margin: "0 0 .6rem" }}>A reserva de {quando} sai do calendário e do histórico. Não dá para desfazer.</p>
        <button type="submit" className="perigo" disabled={enviando}>{enviando ? "Excluindo…" : "Excluir de vez"}</button>
        <div role="status">{estado.erro && <p className="aviso aviso-erro">{estado.erro}</p>}</div>
      </form>
    </details>
  );
}
