"use client";

import { useEffect } from "react";
import { saiDaPagina } from "@/lib/aviso-ao-sair";

const PERGUNTA = "Há alterações não salvas. Sair desta página e perder o que foi digitado?";

/**
 * Hook: enquanto houver alterações não salvas, pede confirmação ao fechar, recarregar ou seguir um link.
 * Não cobre os botões Voltar/Avançar do navegador dentro do portal (o roteador do Next.js não oferece como impedir).
 */
export function useAvisoAoSair(ativo: boolean) {
  useEffect(() => {
    if (!ativo) return;
    const antesDeSair = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    // Os links do Next.js trocam de página sem recarregar: o "beforeunload" não chega a ser disparado.
    const aoClicar = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
      if (!a || e.defaultPrevented) return;
      const clique = { botao: e.button, ctrl: e.ctrlKey, meta: e.metaKey, shift: e.shiftKey, alt: e.altKey };
      if (!saiDaPagina({ href: a.href, target: a.target, download: a.hasAttribute("download") }, clique, location.href)) return;
      if (!window.confirm(PERGUNTA)) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener("beforeunload", antesDeSair);
    document.addEventListener("click", aoClicar, true);
    return () => {
      window.removeEventListener("beforeunload", antesDeSair);
      document.removeEventListener("click", aoClicar, true);
    };
  }, [ativo]);
}
