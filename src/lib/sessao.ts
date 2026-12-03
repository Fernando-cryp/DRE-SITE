import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { consulta } from "@/db";
import { config } from "@/lib/config";
import { COOKIE_SESSAO } from "@/lib/cookie";
import { HORAS_SESSAO, sair, usuarioDaSessao, type Usuario } from "@/modules/usuarios/servico";

const NOME = COOKIE_SESSAO;

/** Tem acesso a alguma área de gestão (administrador ou um dos papéis de editor). */
export const temGestao = (u: Usuario | null) => Boolean(u && (u.administrador || u.editorTic || u.editorNoticias));

export async function exigirGestao() {
  const usuario = await exigirUsuario();
  if (!temGestao(usuario)) redirect("/");
  return usuario;
}

export const usuarioAtual = cache(async () => {
  const token = (await cookies()).get(NOME)?.value;
  if (!token) return null;
  try {
    return await usuarioDaSessao(consulta, token);
  } catch (erro) {
    console.error("Falha ao ler a sessão:", erro);
    return null;
  }
});

export async function exigirUsuario() {
  return (await usuarioAtual()) ?? redirect("/entrar");
}

export async function exigirAdministrador() {
  const usuario = await exigirUsuario();
  if (!usuario.administrador) redirect("/");
  return usuario;
}

export async function exigirEditorTic() {
  const usuario = await exigirUsuario();
  if (!usuario.administrador && !usuario.editorTic) redirect("/");
  return usuario;
}

export async function exigirEditorNoticias() {
  const usuario = await exigirUsuario();
  if (!usuario.administrador && !usuario.editorNoticias) redirect("/");
  return usuario;
}

export async function gravarCookie(token: string) {
  (await cookies()).set(NOME, token, {
    httpOnly: true, sameSite: "lax", secure: config().cookieSeguro, path: "/", maxAge: HORAS_SESSAO * 3600,
  });
}

export async function encerrarSessao() {
  const loja = await cookies();
  const token = loja.get(NOME)?.value;
  if (token) await sair(consulta, token);
  loja.delete(NOME);
}
