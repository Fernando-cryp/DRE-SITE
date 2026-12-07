"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { Resultado, Tipo } from "@/modules/busca/servico";
import { Icone, type NomeIcone } from "./Icones";

const ICONES: Record<Tipo, NomeIcone> = { assunto: "ajuda", manual: "janela", tutorial: "livro", noticia: "jornal", ramal: "telefone" };

/**
 * Campo de busca com sugestões enquanto a pessoa digita (padrão "combobox" da WAI-ARIA).
 * A partir da 2ª letra, mostra até 8 itens mais próximos, tolerando erros de digitação.
 * Setas escolhem, Enter abre a sugestão escolhida (ou envia a busca normal) e Esc fecha a lista.
 * Sem JavaScript, continua sendo um campo comum do formulário.
 */
export function CampoBusca({ id, placeholder, valor = "", em, maxLength = 100, autoFocus }: {
  id: string; placeholder: string; valor?: string; em?: "manuais" | "tutoriais" | "ramais"; maxLength?: number; autoFocus?: boolean;
}) {
  const router = useRouter();
  const lista = `${useId()}-sugestoes`;
  const [texto, setTexto] = useState(valor);
  const [itens, setItens] = useState<Resultado[]>([]);
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(-1);
  const digitou = useRef(false);

  // Pede sugestões numa pausa da digitação; a resposta de uma busca antiga é descartada.
  useEffect(() => {
    if (!digitou.current) return;
    const termo = texto.trim();
    if (termo.length < 2) { setItens([]); setAberto(false); return; }
    const cancelar = new AbortController();
    const espera = setTimeout(async () => {
      try {
        const parametros = new URLSearchParams({ q: termo, ...(em ? { em } : {}) });
        const resposta = await fetch(`/api/sugestoes?${parametros}`, { signal: cancelar.signal });
        const { itens: novos } = (await resposta.json()) as { itens: Resultado[] };
        setItens(novos);
        setAtivo(-1);
        setAberto(true);
      } catch {
        // Cancelada (a pessoa continuou digitando) ou sem rede: fica sem sugestões, a busca normal continua funcionando.
      }
    }, 150);
    return () => { clearTimeout(espera); cancelar.abort(); };
  }, [texto, em]);

  const visivel = aberto && texto.trim().length >= 2;
  const abrir = (r: Resultado) => {
    setAberto(false);
    // Com âncora (#manual-12), navegação completa: assim o navegador rola até o item e o destaca (:target).
    if (r.href.includes("#")) window.location.assign(r.href);
    else router.push(r.href);
  };

  function tecla(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!itens.length) return;
      e.preventDefault();
      setAberto(true);
      const passo = e.key === "ArrowDown" ? 1 : -1;
      // Circula por -1 (o próprio campo) e pelas sugestões 0..n-1.
      setAtivo((a) => ((a + 1 + passo + itens.length + 1) % (itens.length + 1)) - 1);
    } else if (e.key === "Enter" && visivel && ativo >= 0 && itens[ativo]) {
      e.preventDefault();
      abrir(itens[ativo]);
    } else if (e.key === "Escape" && visivel) {
      e.preventDefault();
      setAberto(false);
      setAtivo(-1);
    }
  }

  return (
    <span className="busca-sugestoes">
      <input
        id={id} name="q" type="search" value={texto} placeholder={placeholder} maxLength={maxLength} autoFocus={autoFocus}
        autoComplete="off" role="combobox" aria-autocomplete="list" aria-expanded={visivel && itens.length > 0} aria-controls={lista}
        aria-activedescendant={visivel && ativo >= 0 ? `${lista}-${ativo}` : undefined}
        onChange={(e) => { digitou.current = true; setTexto(e.target.value); }}
        onKeyDown={tecla}
        onBlur={() => setAberto(false)}
        onFocus={() => itens.length && setAberto(true)}
      />
      <ul id={lista} role="listbox" aria-label="Sugestões" className="sugestoes" hidden={!visivel || !itens.length}>
        {itens.map((r, i) => (
          <li
            key={r.href} id={`${lista}-${i}`} role="option" aria-selected={i === ativo}
            // mousedown, e não click: assim o campo não perde o foco (e a lista não fecha) antes de abrir o item.
            onMouseDown={(e) => { e.preventDefault(); abrir(r); }}
            onMouseEnter={() => setAtivo(i)}
          >
            <Icone nome={ICONES[r.tipo]} />
            <span><strong>{r.titulo}</strong><small>{r.detalhe}</small></span>
          </li>
        ))}
      </ul>
      <span className="oculto" role="status" aria-live="polite">
        {visivel ? (itens.length ? `${itens.length} ${itens.length === 1 ? "sugestão" : "sugestões"}. Use as setas para escolher.` : "Nenhuma sugestão.") : ""}
      </span>
    </span>
  );
}
