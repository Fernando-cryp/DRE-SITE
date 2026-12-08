"use server";

import { revalidatePath } from "next/cache";
import { consulta } from "@/db";
import { falhaDeAcao, lerDecisao, lerId, type RetornoAcao } from "@/lib/formulario";
import { exigirGestorAuditorio, exigirUsuario } from "@/lib/sessao";
import { cancelarComoAdministrador, cancelarPedido, decidir, excluirReserva, solicitar } from "./servico";

export type Retorno = RetornoAcao;

/** A agenda pública e a tela de reservas da gestão mostram os mesmos dados. */
function atualizarTelas() {
  revalidatePath("/auditorio");
  revalidatePath("/admin/reservas");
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
  } catch (erro) {
    return falhaDeAcao(erro);
  }
  atualizarTelas();
  return { ok: "Pedido enviado. O Gabinete vai analisar; acompanhe em Meus pedidos." };
}

export async function acaoCancelarPedido(_: Retorno, dados: FormData): Promise<Retorno> {
  const usuario = await exigirUsuario();
  try {
    await cancelarPedido(consulta, usuario, lerId(dados.get("id")));
  } catch (erro) {
    return falhaDeAcao(erro);
  }
  atualizarTelas();
  return { ok: "Pedido cancelado." };
}

export async function acaoDecidir(_: Retorno, dados: FormData): Promise<Retorno> {
  const admin = await exigirGestorAuditorio();
  try {
    await decidir(consulta, admin.id, lerId(dados.get("id")), lerDecisao(dados.get("decisao")));
  } catch (erro) {
    return falhaDeAcao(erro);
  }
  atualizarTelas();
  return {};
}

export async function acaoCancelarReserva(_: Retorno, dados: FormData): Promise<Retorno> {
  const admin = await exigirGestorAuditorio();
  try {
    await cancelarComoAdministrador(consulta, admin.id, lerId(dados.get("id")));
  } catch (erro) {
    return falhaDeAcao(erro);
  }
  atualizarTelas();
  return {};
}

export async function acaoExcluirReserva(_: Retorno, dados: FormData): Promise<Retorno> {
  await exigirGestorAuditorio();
  try {
    await excluirReserva(consulta, lerId(dados.get("id")));
  } catch (erro) {
    return falhaDeAcao(erro);
  }
  atualizarTelas();
  return { ok: "Reserva excluída." };
}
