"use client";

import Link from "next/link";
import { Icone } from "@/components/Icones";

export default function Erro({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="faixa">
      <div className="estado-pagina" role="alert">
        <Icone nome="alerta" />
        <h1>Não foi possível carregar esta página</h1>
        <p>Pode ser uma falha momentânea. Tente de novo; se continuar, avise a equipe de TIC.</p>
        {error.digest && <p className="data">Código para o suporte: {error.digest}</p>}
        <p className="acoes-editor">
          <button type="button" className="botao" onClick={reset}>Tentar de novo</button>
          <Link href="/">Voltar ao início</Link>
        </p>
      </div>
    </div>
  );
}
