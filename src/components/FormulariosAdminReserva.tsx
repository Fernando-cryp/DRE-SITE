"use client";

import { useActionState } from "react";
import { acaoCancelarReserva, acaoDecidir, type Retorno } from "@/modules/auditorio/acoes";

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
