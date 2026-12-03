"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Icone, type NomeIcone } from "./Icones";

export type ItemGestao = { href: string; rotulo: string; icone: NomeIcone; aviso?: number };

/** Menu lateral da gestão. Recebe só as áreas que o usuário pode acessar. */
export function MenuGestao({ itens, nome, papeis }: { itens: ItemGestao[]; nome: string; papeis: string[] }) {
  const caminho = usePathname();
  const ativo = (href: string) => (href === "/admin" ? caminho === "/admin" : caminho === href || caminho.startsWith(`${href}/`));
  return (
    <aside className="gestao-menu">
      <div className="gestao-perfil">
        <span className="gestao-avatar" aria-hidden="true">{nome.trim().charAt(0).toUpperCase()}</span>
        <div>
          <strong>{nome}</strong>
          <small>{papeis.join(" · ")}</small>
        </div>
      </div>
      <nav aria-label="Gestão do portal">
        <ul>
          {itens.map((i) => (
            <li key={i.href}>
              <Link href={i.href} aria-current={ativo(i.href) ? "page" : undefined}>
                <Icone nome={i.icone} />
                <span>{i.rotulo}</span>
                {i.aviso ? <span className="gestao-aviso" title={`${i.aviso} aguardando`}>{i.aviso}<span className="oculto"> aguardando</span></span> : null}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <Link href="/" className="gestao-sair-link"><Icone nome="voltarSeta" />Voltar ao portal</Link>
    </aside>
  );
}

/** Título das telas de gestão, com ações à direita. */
export function TituloGestao({ titulo, texto, voltar, children }: {
  titulo: string; texto?: string; voltar?: { href: string; rotulo: string }; children?: ReactNode;
}) {
  return (
    <header className="gestao-titulo">
      <div>
        {voltar && <Link href={voltar.href} className="voltar"><Icone nome="seta" />{voltar.rotulo}</Link>}
        <h1>{titulo}</h1>
        {texto && <p>{texto}</p>}
      </div>
      {children && <div className="gestao-titulo-acoes">{children}</div>}
    </header>
  );
}
