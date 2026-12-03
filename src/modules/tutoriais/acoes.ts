"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { consulta } from "@/db";
import { falhaDeAcao, lerId, lerIdOpcional, type RetornoAcao } from "@/lib/formulario";
import { exigirEditorTic } from "@/lib/sessao";
import { ErroDeUso } from "@/modules/usuarios/servico";
import { apagarPdf, LIMITE_PDF, salvarPdf } from "./arquivos";
import { atualizar, criar, criarAssunto, excluir, excluirAssunto, validar, type Pdf } from "./servico";

export type Retorno = RetornoAcao;

const falha = (erro: unknown) => falhaDeAcao(erro, "Não foi possível salvar. Tente novamente.");

export async function acaoSalvar(_: Retorno, form: FormData): Promise<Retorno> {
  const usuario = await exigirEditorTic();
  let novo: Pdf | undefined;
  try {
    const id = lerIdOpcional(form.get("id"));
    const dados = await validar(consulta, {
      titulo: String(form.get("titulo") ?? ""),
      assuntoId: Number(form.get("assunto")),
      conteudo: String(form.get("conteudo") ?? ""),
      publicado: form.get("publicado") === "on",
      video: String(form.get("video") ?? ""),
    });
    const enviado = form.get("pdf");
    if (enviado instanceof File && enviado.size > 0) {
      if (enviado.size > LIMITE_PDF) throw new ErroDeUso("O PDF deve ter no máximo 20 MB.");
      novo = {
        arquivo: await salvarPdf(new Uint8Array(await enviado.arrayBuffer())),
        nome: enviado.name.slice(-120),
      };
    }
    if (id) {
      const sobrou = await atualizar(consulta, usuario.id, id, dados, { pdf: novo, remover: form.get("remover") === "on" });
      await apagarPdf(sobrou);
    } else {
      await criar(consulta, usuario.id, dados, novo);
    }
  } catch (erro) {
    await apagarPdf(novo?.arquivo);
    return falha(erro);
  }
  revalidatePath("/", "layout");
  redirect("/admin/tutoriais?salvo=1");
}

export async function acaoExcluir(_: Retorno, form: FormData): Promise<Retorno> {
  await exigirEditorTic();
  try {
    await apagarPdf(await excluir(consulta, lerId(form.get("id"))));
  } catch (erro) {
    return falhaDeAcao(erro, "Não foi possível excluir. Tente novamente.");
  }
  revalidatePath("/", "layout");
  redirect("/admin/tutoriais?excluido=1");
}

export async function acaoCriarAssunto(_: Retorno, form: FormData): Promise<Retorno> {
  await exigirEditorTic();
  try {
    await criarAssunto(consulta, String(form.get("nome") ?? ""));
  } catch (erro) {
    return falha(erro);
  }
  revalidatePath("/", "layout");
  return {};
}

export async function acaoExcluirAssunto(_: Retorno, form: FormData): Promise<Retorno> {
  await exigirEditorTic();
  try {
    await excluirAssunto(consulta, lerId(form.get("id")));
  } catch (erro) {
    return falha(erro);
  }
  revalidatePath("/", "layout");
  return {};
}
