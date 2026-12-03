"use client";

import { useEffect, useState } from "react";
import { Icone } from "./Icones";

/** Compartilhamento sem scripts de terceiros: link copiado, WhatsApp, e-mail e o menu nativo do celular. */
export function Compartilhar({ url, titulo }: { url: string; titulo: string }) {
  const [copiado, setCopiado] = useState(false);
  const [nativo, setNativo] = useState(false);
  // O menu nativo só existe em alguns navegadores; o botão aparece apenas onde funciona.
  useEffect(() => setNativo(typeof navigator !== "undefined" && typeof navigator.share === "function"), []);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      window.prompt("Copie o endereço da notícia:", url);
    }
  }

  const texto = encodeURIComponent(`${titulo} ${url}`);
  return (
    <div className="compartilhar">
      <span className="compartilhar-titulo">Compartilhar</span>
      {nativo && (
        <button type="button" className="secundario" onClick={() => navigator.share({ title: titulo, url }).catch(() => {})}>
          <Icone nome="compartilhar" />Enviar
        </button>
      )}
      <a className="secundario" href={`https://wa.me/?text=${texto}`} target="_blank" rel="noopener noreferrer">
        <Icone nome="conversa" />WhatsApp<span className="oculto"> (abre em nova janela)</span>
      </a>
      <a className="secundario" href={`mailto:?subject=${encodeURIComponent(titulo)}&body=${encodeURIComponent(url)}`}>
        <Icone nome="envelope" />E-mail
      </a>
      <button type="button" className="secundario" onClick={copiar} aria-live="polite">
        <Icone nome={copiado ? "check" : "copiar"} />{copiado ? "Link copiado" : "Copiar link"}
      </button>
    </div>
  );
}
