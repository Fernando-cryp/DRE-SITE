"use server";

import { revalidatePath } from "next/cache";
import { consulta } from "@/db";
import { exigirAdministrador, exigirUsuario } from "@/lib/sessao";
import { ErroDeUso } from "@/modules/usuarios/servico";
import { cancelarComoAdministrador, cancelarPedido, decidir, solicitar } from "./servico";

export type Retorno = { erro?: string; sucesso?: string };

function falha(erro: unknown): Retorno {
  if (erro instanceof ErroDeUso) return { erro: erro.message };
  console.error(erro);
  return { erro: "Não foi possível concluir. Tente novamente." };
}

export async function acaoSolicitar(_: Retorno, dados: FormData): Promise<Retorno> {
  const usuario = await exigirUsuario();
  const campo = (nome: string) => String(dados.get(nome) ?? "");
  try {
    await solicitar(consulta, usuario, {
      data: campo("data"), inicio: campo("inicio"), fim: campo("fim"),
      projetor: dados.get("projetor") === "on",
      microfone: dados.get("microfone") === "on",
      computador: dados.get("computador") === "on",
    });
    revalidatePath("/auditorio");
    revalidatePath("/admin/reservas");
    return { sucesso: "Pedido enviado. Um administrador vai analisar; acompanhe em Meus pedidos." };
  } catch (erro) {
    return falha(erro);
  }
}

export async function acaoCancelarPedido(_: Retorno, dados: FormData): Promise<Retorno> {
  const usuario = await exigirUsuario();
  try {
    await cancelarPedido(consulta, usuario, Number(dados.get("id")));
    revalidatePath("/auditorio");
    revalidatePath("/admin/reservas");
    return { sucesso: "Pedido cancelado." };
  } catch (erro) {
    return falha(erro);
  }
}

export async function acaoDecidir(_: Retorno, dados: FormData): Promise<Retorno> {
  const admin = await exigirAdministrador();
  try {
    await decidir(consulta, admin.id, Number(dados.get("id")), dados.get("decisao") === "aprovar");
    revalidatePath("/admin/reservas");
    revalidatePath("/auditorio");
    return {};
  } catch (erro) {
    return falha(erro);
  }
}

export async function acaoCancelarReserva(_: Retorno, dados: FormData): Promise<Retorno> {
  const admin = await exigirAdministrador();
  try {
    await cancelarComoAdministrador(consulta, admin.id, Number(dados.get("id")));
    revalidatePath("/admin/reservas");
    revalidatePath("/auditorio");
    return {};
  } catch (erro) {
    return falha(erro);
  }
}
