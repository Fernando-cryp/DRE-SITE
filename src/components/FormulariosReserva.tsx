"use client";

import { useActionState, useState } from "react";
import { acaoCancelarPedido, acaoSolicitar, type Retorno } from "@/modules/auditorio/acoes";

const inicial: Retorno = {};

export function Mensagem({ estado }: { estado: Retorno }) {
  return (
    <div role="status">
      {estado.erro && <p className="aviso aviso-erro">{estado.erro}</p>}
      {estado.ok && <p className="aviso aviso-ok">{estado.ok}</p>}
    </div>
  );
}

export function FormularioPedido({ data, minimo }: { data: string; minimo: string }) {
  const [estado, acao, enviando] = useActionState(acaoSolicitar, inicial);
  // Campos controlados: o que foi digitado não se perde se houver erro.
  const [v, setV] = useState({ data, inicio: "", fim: "", projetor: false, microfone: false, computador: false });
  const texto = (nome: "data" | "inicio" | "fim") => ({
    name: nome, value: v[nome], required: true,
    onChange: (e: { target: { value: string } }) => setV({ ...v, [nome]: e.target.value }),
  });
  return (
    <form action={acao} className="formulario">
      <Mensagem estado={estado} />
      <label>Data<input type="date" min={minimo} {...texto("data")} /></label>
      <div className="dupla">
        <label>Início<input type="time" min="07:00" max="18:00" {...texto("inicio")} /></label>
        <label>Fim<input type="time" min="07:00" max="18:00" {...texto("fim")} /></label>
      </div>
      <p className="legenda">Recursos necessários</p>
      <div className="recursos">
        {(["projetor", "microfone", "computador"] as const).map((r) => (
          <label key={r} className="opcao">
            <input type="checkbox" name={r} checked={v[r]} onChange={(e) => setV({ ...v, [r]: e.target.checked })} />
            {r[0]!.toUpperCase() + r.slice(1)}
          </label>
        ))}
      </div>
      <button type="submit" disabled={enviando}>{enviando ? "Enviando..." : "Enviar pedido"}</button>
    </form>
  );
}

export function CancelarPedido({ id }: { id: number }) {
  const [estado, acao, enviando] = useActionState(acaoCancelarPedido, inicial);
  return (
    <details className="cancelar">
      <summary>Cancelar pedido</summary>
      <form action={acao}>
        <input type="hidden" name="id" value={id} />
        <button type="submit" className="secundario" disabled={enviando}>Confirmar cancelamento</button>
        <Mensagem estado={estado} />
      </form>
    </details>
  );
}
