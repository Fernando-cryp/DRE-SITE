"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { diaVizinho } from "@/modules/auditorio/calendario";

const TECLAS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"]);

/**
 * Grade do calendário navegável pelas setas: o Tab entra só no dia escolhido (em vez de passar
 * pelos 31 dias) e as setas andam entre os dias. Sem JavaScript, todos os dias seguem no Tab.
 */
export function CalendarioTeclado({ children }: { children: ReactNode }) {
  const grade = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Com o foco na grade, a posição escolhida pelas setas é mantida.
    if (grade.current?.contains(document.activeElement)) return;
    const dias = [...(grade.current?.querySelectorAll<HTMLAnchorElement>("a[data-dia]") ?? [])];
    const atual = dias.find((d) => d.hasAttribute("aria-current")) ?? dias[0];
    for (const d of dias) d.tabIndex = d === atual ? 0 : -1;
  });

  function teclar(e: KeyboardEvent<HTMLDivElement>) {
    const origem = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-dia]");
    if (!origem || !TECLAS.has(e.key)) return;
    e.preventDefault();
    const alvo = diaVizinho(origem.dataset.dia!, e.key);
    const destino = alvo && grade.current?.querySelector<HTMLAnchorElement>(`a[data-dia="${alvo}"]`);
    if (!destino) return;
    origem.tabIndex = -1;
    destino.tabIndex = 0;
    destino.focus();
  }

  return <div ref={grade} className="calendario" onKeyDown={teclar}>{children}</div>;
}
