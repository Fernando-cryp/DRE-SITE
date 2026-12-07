import type { Metadata } from "next";
import type { ReactNode } from "react";
import { MenuGestao, type ItemGestao } from "@/components/Gestao";
import { consulta } from "@/db";
import { exigirGestao } from "@/lib/sessao";
import { pedidosPendentes } from "@/modules/auditorio/servico";
import { cadastrosPendentes, ehDoGabinete, gereAuditorio } from "@/modules/usuarios/servico";

// A área de gestão não deve aparecer em buscadores.
export const metadata: Metadata = { title: { default: "Gestão", template: "%s | Gestão" }, robots: { index: false, follow: false } };

/**
 * Estrutura da gestão. Cada página ainda confere a própria permissão:
 * o layout só decide quais áreas aparecem no menu.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const u = await exigirGestao();
  const auditorio = gereAuditorio(u);
  const [pedidos, cadastros] = await Promise.all([
    auditorio ? pedidosPendentes(consulta) : [],
    u.administrador ? cadastrosPendentes(consulta) : [],
  ]);
  const itens: (ItemGestao & { pode: boolean })[] = [
    { pode: true, href: "/admin", rotulo: "Visão geral", icone: "painel" },
    { pode: u.administrador || u.editorNoticias, href: "/admin/noticias", rotulo: "Notícias", icone: "jornal" },
    { pode: u.administrador || u.editorTic, href: "/admin/tutoriais", rotulo: "Tutoriais", icone: "livro" },
    { pode: u.administrador || u.editorTic, href: "/admin/ramais", rotulo: "Ramais", icone: "telefone" },
    { pode: u.administrador || u.editorTic, href: "/admin/manuais", rotulo: "Manuais", icone: "janela" },
    { pode: auditorio, href: "/admin/reservas", rotulo: "Auditório", icone: "calendario", aviso: pedidos.length },
    { pode: u.administrador, href: "/admin/usuarios", rotulo: "Usuários", icone: "pessoas", aviso: cadastros.length },
  ];
  const papeis = [
    u.administrador && "Administrador",
    u.editorNoticias && "Editor de notícias",
    u.editorTic && "Editor TIC",
    !u.administrador && ehDoGabinete(u.setor) && "Gabinete: auditório",
  ].filter((p): p is string => Boolean(p));

  return (
    <div className="gestao faixa">
      <MenuGestao itens={itens.filter((i) => i.pode).map(({ pode: _, ...i }) => i)} nome={u.nome} papeis={papeis} />
      <div>{children}</div>
    </div>
  );
}
