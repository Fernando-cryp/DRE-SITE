"use client";

import { Icone } from "./Icones";

/** Abre a impressão do navegador; o estilo de impressão esconde menus, botões e rodapé. */
export function BotaoImprimir() {
  return (
    <button type="button" className="botao botao-claro" onClick={() => window.print()}>
      <Icone nome="impressora" />Imprimir
    </button>
  );
}
