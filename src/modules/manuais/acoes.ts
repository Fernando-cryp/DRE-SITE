"use server";

import { revalidatePath } from "next/cache";
import { consulta } from "@/db";
import { falhaDeAcao, lerId, lerIdOpcional, type RetornoAcao } from "@/lib/formulario";
import { exigirEditorTic } from "@/lib/sessao";
// Os PDFs dos manuais usam o mesmo armazenamento (e as mesmas validações) dos tutoriais.
import { apagarPdf, LIMITE_PDF, salvarPdf } from "@/modules/tutoriais/arquivos";
import { ErroDeUso } from "@/modules/usuarios/servico";
import { excluir, salvar, type Pdf } from "./servico";

export type Retorno = RetornoAcao;

function atualizarTelas() {
  revalidatePath("/admin/manuais");
  revalidatePath("/manuais");
}

export async function acaoSalvarManual(_: Retorno, form: FormData): Promise<Retorno> {
  await exigirEditorTic();
  const campo = (nome: string) => String(form.get(nome) ?? "");
  let novo: Pdf | undefined;
  try {
    const id = lerIdOpcional(form.get("id"));
    const enviado = form.get("pdf");
    if (enviado instanceof File && enviado.size > 0) {
      if (enviado.size > LIMITE_PDF) throw new ErroDeUso("O PDF deve ter no máximo 20 MB.");
      novo = { arquivo: await salvarPdf(new Uint8Array(await enviado.arrayBuffer())), nome: enviado.name.slice(-120) };
    }
    const sobrou = await salvar(
      consulta,
      { id, nome: campo("nome"), categoria: campo("categoria"), descricao: campo("descricao"), endereco: campo("endereco"), email: campo("email") },
      { pdf: novo, remover: form.get("remover") === "on" },
    );
    await apagarPdf(sobrou);
  } catch (erro) {
    // O arquivo enviado não chegou ao banco: não fica sobrando no disco.
    await apagarPdf(novo?.arquivo);
    return falhaDeAcao(erro, "Não foi possível salvar. Tente novamente.");
  }
  atualizarTelas();
  return { ok: "Salvo." };
}

export async function acaoExcluirManual(_: Retorno, form: FormData): Promise<Retorno> {
  await exigirEditorTic();
  try {
    await apagarPdf(await excluir(consulta, lerId(form.get("id"))));
  } catch (erro) {
    return falhaDeAcao(erro, "Não foi possível excluir. Tente novamente.");
  }
  atualizarTelas();
  return { ok: "Ferramenta excluída." };
}
