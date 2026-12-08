"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { consulta } from "@/db";
import { falhaDeAcao, lerId, lerIdOpcional, type RetornoAcao } from "@/lib/formulario";
import { exigirEditorNoticias } from "@/lib/sessao";
import { ErroDeUso } from "@/modules/usuarios/servico";
import { apagarImagem, LIMITE_IMAGEM, salvarImagem } from "./arquivos";
import { atualizar, criar, criarCategoria, excluir, excluirCategoria, trocarCategoria, validar } from "./servico";

export type Retorno = RetornoAcao;

const falha = (erro: unknown) => falhaDeAcao(erro, "Não foi possível salvar. Tente novamente.");

export async function acaoSalvarNoticia(_: Retorno, form: FormData): Promise<Retorno> {
  const usuario = await exigirEditorNoticias();
  let nova: string | undefined;
  try {
    const id = lerIdOpcional(form.get("id"));
    const dados = await validar(consulta, {
      titulo: String(form.get("titulo") ?? ""),
      categoriaId: Number(form.get("categoria")),
      texto: String(form.get("texto") ?? ""),
      data: String(form.get("data") ?? ""),
      publicado: form.get("publicado") === "on",
    });
    const enviada = form.get("capa");
    if (enviada instanceof File && enviada.size > 0) {
      if (enviada.size > LIMITE_IMAGEM) throw new ErroDeUso("A imagem deve ter no máximo 5 MB.");
      nova = await salvarImagem(new Uint8Array(await enviada.arrayBuffer()));
    }
    if (id) await apagarImagem(await atualizar(consulta, usuario.id, id, dados, { capa: nova, remover: form.get("remover") === "on" }));
    else await criar(consulta, usuario.id, dados, nova);
  } catch (erro) {
    await apagarImagem(nova);
    return falha(erro);
  }
  revalidatePath("/", "layout");
  redirect("/admin/noticias?salvo=1");
}

export async function acaoExcluirNoticia(_: Retorno, form: FormData): Promise<Retorno> {
  await exigirEditorNoticias();
  try {
    await apagarImagem(await excluir(consulta, lerId(form.get("id"))));
  } catch (erro) {
    return falhaDeAcao(erro, "Não foi possível excluir. Tente novamente.");
  }
  revalidatePath("/", "layout");
  redirect("/admin/noticias?excluida=1");
}

export async function acaoCriarCategoria(_: Retorno, form: FormData): Promise<Retorno> {
  await exigirEditorNoticias();
  try {
    await criarCategoria(consulta, String(form.get("nome") ?? ""));
  } catch (erro) {
    return falha(erro);
  }
  revalidatePath("/", "layout");
  return {};
}

export async function acaoExcluirCategoria(_: Retorno, form: FormData): Promise<Retorno> {
  await exigirEditorNoticias();
  try {
    await excluirCategoria(consulta, lerId(form.get("id")));
  } catch (erro) {
    return falha(erro);
  }
  revalidatePath("/", "layout");
  return {};
}

/** Muda a categoria direto na lista da gestão, sem abrir o formulário da notícia. */
export async function acaoTrocarCategoria(_: Retorno, form: FormData): Promise<Retorno> {
  const usuario = await exigirEditorNoticias();
  let nome: string;
  try {
    nome = await trocarCategoria(consulta, usuario.id, lerId(form.get("id")), Number(form.get("categoria")));
  } catch (erro) {
    return falha(erro);
  }
  revalidatePath("/", "layout");
  return { ok: `Movida para ${nome}.` };
}
