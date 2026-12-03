"use server";

import { revalidatePath } from "next/cache";
import { consulta } from "@/db";
import { falhaDeAcao, lerId, lerIdOpcional, type RetornoAcao } from "@/lib/formulario";
import { exigirEditorTic } from "@/lib/sessao";
import { excluir, salvar } from "./servico";

export type Retorno = RetornoAcao;

export async function acaoSalvarRamal(_: Retorno, form: FormData): Promise<Retorno> {
  await exigirEditorTic();
  try {
    await salvar(consulta, {
      id: lerIdOpcional(form.get("id")),
      setor: String(form.get("setor") ?? ""),
      numeros: String(form.get("numeros") ?? ""),
    });
  } catch (erro) {
    return falhaDeAcao(erro, "Não foi possível salvar. Tente novamente.");
  }
  revalidatePath("/admin/ramais");
  revalidatePath("/ramais");
  return { ok: "Salvo." };
}

export async function acaoExcluirRamal(_: Retorno, form: FormData): Promise<Retorno> {
  await exigirEditorTic();
  try {
    await excluir(consulta, lerId(form.get("id")));
  } catch (erro) {
    return falhaDeAcao(erro, "Não foi possível excluir. Tente novamente.");
  }
  revalidatePath("/admin/ramais");
  revalidatePath("/ramais");
  return { ok: "Setor excluído." };
}
