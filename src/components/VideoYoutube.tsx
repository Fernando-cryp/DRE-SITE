"use client";

import { useEffect, useRef, useState } from "react";
import { Icone } from "./Icones";

/**
 * O vídeo do YouTube só é carregado quando a pessoa pede: a página abre mais rápido
 * e o YouTube não é contatado por quem só veio ler o tutorial.
 */
export function VideoYoutube({ id, titulo }: { id: string; titulo: string }) {
  const [ativo, setAtivo] = useState(false);
  const quadro = useRef<HTMLIFrameElement>(null);
  // O botão some ao clicar: o foco vai para o vídeo, e não para o início da página.
  useEffect(() => { if (ativo) quadro.current?.focus(); }, [ativo]);

  if (ativo) {
    return (
      <iframe
        ref={quadro}
        className="video"
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
        title={`Vídeo: ${titulo}`}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    );
  }
  return (
    <button type="button" className="video video-capa" onClick={() => setAtivo(true)}>
      <span className="video-capa-icone"><Icone nome="video" /></span>
      <span className="video-capa-texto">Assistir ao vídeo</span>
      <small>O vídeo é carregado do YouTube ao clicar.</small>
    </button>
  );
}
