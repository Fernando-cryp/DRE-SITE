"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { consulta } from "@/db";
import { config } from "@/lib/config";
import { falhaDeAcao, lerId, type RetornoAcao } from "@/lib/formulario";
import { ipDoPedido, permitir } from "@/lib/limite";
import { encerrarSessao, exigirAdministrador, gravarCookie } from "@/lib/sessao";
import { alterarAtivo, aprovarCadastro, cadastrar, criarConvite, criarUsuario, definirAdministrador, definirPapeis, definirSenha, entrar, ErroDeUso, recusarCadastro } from "./servico";

export type Estado = { erro?: string; link?: string; ok?: string };

const texto = (dados: FormData, campo: string) => String(dados.get(campo) ?? "");

/** Mostra apenas mensagens escritas por nós; erros técnicos vão para o log. */
function falha(erro: unknown): Estado {
  if (erro instanceof ErroDeUso) return { erro: erro.message };
  console.error(erro);
  return { erro: "Não foi possível concluir. Verifique se o banco de dados está ligado." };
}

const linkDeSenha = (token: string) => `${config().url}/definir-senha?token=${token}`;

/** Limite por IP para ações públicas, somado ao limite por e-mail que já existe no banco. */
async function dentroDoLimite(acao: string, maximo: number, minutos: number) {
  return permitir(`${acao}:${ipDoPedido(await headers())}`, maximo, minutos * 60_000);
}
const MUITAS_TENTATIVAS: Estado = { erro: "Muitas tentativas a partir desta rede. Aguarde alguns minutos e tente de novo." };

export async function acaoEntrar(_: Estado, dados: FormData): Promise<Estado> {
  if (!(await dentroDoLimite("entrar", 30, 15))) return MUITAS_TENTATIVAS;
  try {
    await gravarCookie(await entrar(consulta, texto(dados, "email"), texto(dados, "senha")));
  } catch (erro) {
    return falha(erro);
  }
  redirect("/");
}

export async function acaoSair() {
  await encerrarSessao();
  redirect("/");
}

export async function acaoDefinirSenha(_: Estado, dados: FormData): Promise<Estado> {
  if (!(await dentroDoLimite("senha", 10, 15))) return MUITAS_TENTATIVAS;
  if (texto(dados, "senha") !== texto(dados, "confirmacao")) return { erro: "As senhas não são iguais." };
  try {
    await definirSenha(consulta, texto(dados, "token"), texto(dados, "senha"));
  } catch (erro) {
    return falha(erro);
  }
  redirect("/entrar?senha=criada");
}

export async function acaoCriarUsuario(_: Estado, dados: FormData): Promise<Estado> {
  await exigirAdministrador();
  try {
    const id = await criarUsuario(
      consulta,
      {
        nome: texto(dados, "nome"), email: texto(dados, "email"), setor: texto(dados, "setor"),
        administrador: dados.get("administrador") === "on",
        editorNoticias: dados.get("editorNoticias") === "on",
        editorTic: dados.get("editorTic") === "on",
      },
      config().dominios,
    );
    const token = await criarConvite(consulta, id);
    revalidatePath("/admin/usuarios");
    return { link: linkDeSenha(token) };
  } catch (erro) {
    return falha(erro);
  }
}

export async function acaoCadastrar(_: Estado, dados: FormData): Promise<Estado> {
  // Campo escondido que só robôs preenchem.
  if (texto(dados, "site")) return { ok: "Cadastro enviado." };
  if (!(await dentroDoLimite("cadastro", 5, 60))) return MUITAS_TENTATIVAS;
  if (texto(dados, "senha") !== texto(dados, "confirmacao")) return { erro: "As senhas não são iguais." };
  try {
    await cadastrar(consulta, { nome: texto(dados, "nome"), email: texto(dados, "email"), setor: texto(dados, "setor"), senha: texto(dados, "senha") }, config().dominios);
    revalidatePath("/admin/usuarios");
    return { ok: "Cadastro enviado. Você poderá entrar assim que o TIC aprovar." };
  } catch (erro) {
    return falha(erro);
  }
}

export async function acaoAprovar(_: RetornoAcao, dados: FormData): Promise<RetornoAcao> {
  await exigirAdministrador();
  try {
    const id = lerId(dados.get("id"));
    const decisao = dados.get("decisao");
    if (decisao !== "aprovar" && decisao !== "recusar") throw new ErroDeUso("Escolha aprovar ou recusar.");
    if (decisao === "aprovar") await aprovarCadastro(consulta, id);
    else await recusarCadastro(consulta, id);
  } catch (erro) {
    return falhaDeAcao(erro);
  }
  revalidatePath("/admin", "layout");
  return {};
}

export async function acaoNovoLink(_: Estado, dados: FormData): Promise<Estado> {
  await exigirAdministrador();
  try {
    return { link: linkDeSenha(await criarConvite(consulta, lerId(dados.get("id")))) };
  } catch (erro) {
    return falha(erro);
  }
}

/** Ninguém altera a própria conta por aqui, para não perder o acesso sem querer. */
function outroUsuario(dados: FormData, eu: { id: number }) {
  const id = lerId(dados.get("id"));
  if (id === eu.id) throw new ErroDeUso("Você não pode alterar a sua própria conta.");
  return id;
}

export async function acaoAlterarAtivo(_: RetornoAcao, dados: FormData): Promise<RetornoAcao> {
  const eu = await exigirAdministrador();
  try {
    await alterarAtivo(consulta, outroUsuario(dados, eu), dados.get("ativo") === "true");
  } catch (erro) {
    return falhaDeAcao(erro);
  }
  revalidatePath("/admin/usuarios");
  return {};
}

/** Só administradores concedem ou removem os papéis de editor; o acesso de administrador não muda aqui. */
export async function acaoPapeis(_: RetornoAcao, dados: FormData): Promise<RetornoAcao> {
  const eu = await exigirAdministrador();
  try {
    await definirPapeis(consulta, outroUsuario(dados, eu), {
      editorNoticias: dados.get("editorNoticias") === "on",
      editorTic: dados.get("editorTic") === "on",
    });
  } catch (erro) {
    return falhaDeAcao(erro);
  }
  revalidatePath("/admin", "layout");
  return { ok: "Papéis atualizados." };
}

export async function acaoAdministrador(_: RetornoAcao, dados: FormData): Promise<RetornoAcao> {
  const eu = await exigirAdministrador();
  try {
    await definirAdministrador(consulta, outroUsuario(dados, eu), dados.get("admin") === "true");
  } catch (erro) {
    return falhaDeAcao(erro);
  }
  revalidatePath("/admin/usuarios");
  return {};
}
