"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logos } from "@/lib/logos";
import { acaoSair } from "@/modules/usuarios/acoes";
import { Icone } from "./Icones";

export type UsuarioTopo = { nome: string; gestao: boolean } | null;

const itens = [
  { href: "/", rotulo: "Início" },
  { href: "/noticias", rotulo: "Notícias" },
  { href: "/tutoriais", rotulo: "Tutoriais" },
  { href: "/manuais", rotulo: "Manuais" },
  { href: "/ramais", rotulo: "Ramais" },
  { href: "/auditorio", rotulo: "Auditório" },
  { href: "/suporte", rotulo: "Suporte" },
];

/**
 * Cabeçalho conforme o Manual de Identidade Visual 2025: o logotipo oficial da Prefeitura, com a margem
 * de preservação (altura do "S"), e o nome da DRE como texto do site, afastado do logo (não é uma assinatura
 * de secretaria, que o manual reserva ao uso interno). O menu fica numa faixa no azul institucional.
 */
export function Cabecalho({ usuario, sigla }: { usuario: UsuarioTopo; sigla: string }) {
  const caminho = usePathname();
  const [aberto, setAberto] = useState(false);
  const botao = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLElement>(null);
  const ativo = (href: string) => (href === "/" ? caminho === "/" : caminho === href || caminho.startsWith(`${href}/`));
  const fechar = () => setAberto(false);

  // Esc fecha o menu e devolve o foco ao botão; clicar fora também fecha.
  useEffect(() => {
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAberto(false);
      botao.current?.focus();
    };
    const clique = (e: PointerEvent) => {
      const alvo = e.target as Node;
      if (!menu.current?.contains(alvo) && !botao.current?.contains(alvo)) setAberto(false);
    };
    document.addEventListener("keydown", tecla);
    document.addEventListener("pointerdown", clique);
    return () => {
      document.removeEventListener("keydown", tecla);
      document.removeEventListener("pointerdown", clique);
    };
  }, [aberto]);

  return (
    <header className="topo">
      <a href="#conteudo" className="pular">Ir para o conteúdo</a>
      <div className="faixa topo-principal">
        {/* Um só link para o início; o nome lido começa pelo texto do logo (WCAG 2.5.3). */}
        <Link href="/" className="marca" onClick={fechar}>
          <span className="marca-logo"><Image src={logos.horizontalFundoClaro} alt="Prefeitura de São Paulo" priority sizes="(max-width: 40rem) 164px, 220px" /></span>
          <span className="marca-texto">
            <strong>{sigla}</strong>
            <small>Diretoria Regional de Educação</small>
            <span className="oculto"> (página inicial)</span>
          </span>
        </Link>

        <div className="topo-conta">
          <Link href="/busca" className="topo-acao" aria-current={ativo("/busca") ? "page" : undefined}><Icone nome="lupa" />Buscar</Link>
          {usuario ? (
            <>
              <span className="topo-usuario" title={usuario.nome}>{usuario.nome}</span>
              {usuario.gestao && (
                <Link href="/admin" className="topo-acao" aria-current={ativo("/admin") ? "page" : undefined}><Icone nome="painel" />Gestão</Link>
              )}
              <form action={acaoSair}>
                <button type="submit" className="topo-acao"><Icone nome="sair" />Sair</button>
              </form>
            </>
          ) : (
            <Link href="/entrar" className="topo-acao" aria-current={ativo("/entrar") ? "page" : undefined}><Icone nome="entrar" />Entrar</Link>
          )}
        </div>

        <button
          ref={botao} type="button" className="menu-botao"
          aria-expanded={aberto} aria-controls="menu-principal" onClick={() => setAberto(!aberto)}
        >
          <Icone nome={aberto ? "fechar" : "menu"} />
          {/* No celular o rótulo some da tela, mas continua lido pelo leitor de tela. */}
          <span className="menu-rotulo">{aberto ? "Fechar" : "Menu"}</span>
          <span className="oculto">{aberto ? " o menu" : " de navegação"}</span>
        </button>
      </div>

      <nav id="menu-principal" ref={menu} aria-label="Principal" className={aberto ? "menu aberto" : "menu"}>
        <div className="faixa menu-linha">
          <ul className="menu-itens">
            {itens.map((item) => (
              <li key={item.href}>
                <Link href={item.href} aria-current={ativo(item.href) ? "page" : undefined} onClick={fechar}>{item.rotulo}</Link>
              </li>
            ))}
          </ul>
          {/* Só no celular: a busca e a conta, que no computador ficam ao lado do logo. */}
          <div className="menu-conta">
            <Link href="/busca" onClick={fechar}><Icone nome="lupa" />Buscar no portal</Link>
            {usuario ? (
              <>
                {usuario.gestao && <Link href="/admin" onClick={fechar}><Icone nome="painel" />Gestão do portal</Link>}
                <form action={acaoSair}><button type="submit"><Icone nome="sair" />Sair ({usuario.nome})</button></form>
              </>
            ) : (
              <>
                <Link href="/entrar" onClick={fechar}><Icone nome="entrar" />Entrar</Link>
                <Link href="/cadastro" onClick={fechar}><Icone nome="usuario" />Criar cadastro</Link>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}
