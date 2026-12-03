"use client";

import { useActionState } from "react";
import { acaoCadastrar, acaoCriarUsuario, acaoDefinirSenha, acaoEntrar, acaoNovoLink, type Estado } from "@/modules/usuarios/acoes";

const inicial: Estado = {};

function Retorno({ estado }: { estado: Estado }) {
  return (
    <div role="status">
      {estado.erro && <p className="aviso aviso-erro">{estado.erro}</p>}
      {estado.ok && <p className="aviso aviso-ok">{estado.ok}</p>}
      {estado.link && (
        <p className="aviso">
          Envie este link somente para a própria pessoa. Vale por 48 horas e uma única vez:<br />
          <code className="link-convite">{estado.link}</code>
        </p>
      )}
    </div>
  );
}

export function FormularioEntrar() {
  const [estado, acao, enviando] = useActionState(acaoEntrar, inicial);
  return (
    <form action={acao} className="formulario">
      <Retorno estado={estado} />
      <label>E-mail institucional<input name="email" type="email" autoComplete="username" required /></label>
      <label>Senha do portal<input name="senha" type="password" autoComplete="current-password" required /></label>
      <button type="submit" disabled={enviando}>{enviando ? "Entrando..." : "Entrar"}</button>
    </form>
  );
}

export function FormularioCadastro({ dominios }: { dominios: string[] }) {
  const [estado, acao, enviando] = useActionState(acaoCadastrar, inicial);
  const dominio = dominios.map((d) => `@${d}`).join(" ou ");
  return (
    <form action={acao} className="formulario">
      <Retorno estado={estado} />
      <label>Nome completo<input name="nome" autoComplete="name" maxLength={80} required /></label>
      <label>Setor<input name="setor" maxLength={80} required /></label>
      <label>E-mail institucional<input name="email" type="email" autoComplete="username" required aria-describedby="dominio-aceito" /><span id="dominio-aceito" className="dica-campo">Use o seu e-mail {dominio}</span></label>
      <label>Crie uma senha (mínimo de 10 caracteres)<input name="senha" type="password" autoComplete="new-password" minLength={10} maxLength={128} required /></label>
      <label>Repita a senha<input name="confirmacao" type="password" autoComplete="new-password" required /></label>
      <div className="oculto" aria-hidden="true"><input name="site" tabIndex={-1} autoComplete="off" /></div>
      <button type="submit" disabled={enviando}>{enviando ? "Enviando..." : "Enviar cadastro"}</button>
    </form>
  );
}

export function FormularioSenha({ token }: { token: string }) {
  const [estado, acao, enviando] = useActionState(acaoDefinirSenha, inicial);
  return (
    <form action={acao} className="formulario">
      <Retorno estado={estado} />
      <input type="hidden" name="token" value={token} />
      <label>Nova senha (mínimo de 10 caracteres)<input name="senha" type="password" autoComplete="new-password" minLength={10} maxLength={128} required /></label>
      <label>Repita a senha<input name="confirmacao" type="password" autoComplete="new-password" required /></label>
      <button type="submit" disabled={enviando}>Criar senha</button>
    </form>
  );
}

export function FormularioUsuario() {
  const [estado, acao, enviando] = useActionState(acaoCriarUsuario, inicial);
  return (
    <form action={acao} className="formulario">
      <Retorno estado={estado} />
      <label>Nome<input name="nome" maxLength={80} required /></label>
      <label>E-mail institucional<input name="email" type="email" required /></label>
      <label>Setor<input name="setor" maxLength={80} required /></label>
      <fieldset className="grupo-campos">
        <legend>Papéis (opcional)</legend>
        <label className="opcao"><input name="editorNoticias" type="checkbox" />Editor de notícias</label>
        <label className="opcao"><input name="editorTic" type="checkbox" />Editor TIC</label>
        <label className="opcao"><input name="administrador" type="checkbox" />Administrador (acesso total)</label>
      </fieldset>
      <button type="submit" disabled={enviando}>{enviando ? "Cadastrando…" : "Cadastrar e gerar link"}</button>
    </form>
  );
}

export function NovoLink({ id }: { id: number }) {
  const [estado, acao, enviando] = useActionState(acaoNovoLink, inicial);
  return (
    <form action={acao} className="form-acao">
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="secundario" disabled={enviando}>Gerar link de senha</button>
      <Retorno estado={estado} />
    </form>
  );
}
