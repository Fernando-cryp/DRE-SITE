import { FormAcao } from "@/components/FormAcao";
import { FormularioUsuario, NovoLink } from "@/components/FormulariosAcesso";
import { TituloGestao } from "@/components/Gestao";
import { Icone } from "@/components/Icones";
import { consulta } from "@/db";
import { exigirAdministrador } from "@/lib/sessao";
import { acaoAdministrador, acaoAlterarAtivo, acaoAprovar, acaoPapeis } from "@/modules/usuarios/acoes";
import { cadastrosPendentes, ehDoGabinete, listarContas, type Conta } from "@/modules/usuarios/servico";

export const dynamic = "force-dynamic";
export const metadata = { title: "Usuários" };

function Papeis({ u }: { u: Conta }) {
  const lista = [
    u.administrador && <span key="a" className="selo selo-azul"><Icone nome="escudo" />Administrador</span>,
    u.editorNoticias && <span key="n" className="selo selo-verde"><Icone nome="jornal" />Editor de notícias</span>,
    u.editorTic && <span key="t" className="selo selo-verde"><Icone nome="livro" />Editor TIC</span>,
    !u.administrador && ehDoGabinete(u.setor) && <span key="g" className="selo selo-verde"><Icone nome="calendario" />Gabinete: auditório</span>,
    !u.ativo && <span key="d" className="selo selo-vermelho">Desativado</span>,
    u.ativo && !u.temSenha && <span key="s" className="selo selo-amarelo">Senha não criada</span>,
  ].filter(Boolean);
  return lista.length ? <span className="selos">{lista}</span> : <span className="data">Sem papéis de gestão</span>;
}

export default async function Usuarios() {
  const eu = await exigirAdministrador();
  const [contas, pendentes] = await Promise.all([listarContas(consulta), cadastrosPendentes(consulta)]);
  return (
    <>
      <TituloGestao titulo="Usuários e permissões" texto="Aprove cadastros, defina papéis e gere links de senha." />

      <div className="gestao-colunas">
        <div className="pilha">
          <section>
            <h2 className="gestao-subtitulo">Aguardando aprovação <span className={pendentes.length ? "selo selo-amarelo" : "selo"}>{pendentes.length}</span></h2>
            {pendentes.length === 0 ? (
              <div className="vazio"><Icone nome="check" /><strong>Nenhum cadastro aguardando</strong></div>
            ) : (
              <ul className="lista">
                {pendentes.map((p) => (
                  <li key={p.id} className="pessoa">
                    <p>
                      <strong>{p.nome}</strong><br /><span className="data">{p.email} · {p.setor}</span>
                      {ehDoGabinete(p.setor) && <><br /><span className="selo selo-amarelo">Ao aprovar, terá acesso à agenda do auditório (setor Gabinete)</span></>}
                    </p>
                    <div className="acoes-editor">
                      <FormAcao acao={acaoAprovar} campos={{ id: p.id }}>
                        <button type="submit" name="decisao" value="aprovar">Aprovar</button>
                      </FormAcao>
                      {/* Recusar apaga o pedido: pede confirmação, como as demais exclusões. */}
                      <details className="cancelar" style={{ marginTop: ".55rem" }}>
                        <summary>Recusar</summary>
                        <p className="ajuda">O pedido de cadastro será apagado. A pessoa poderá se cadastrar de novo.</p>
                        <FormAcao acao={acaoAprovar} campos={{ id: p.id }}>
                          <button type="submit" name="decisao" value="recusar" className="perigo">Confirmar recusa</button>
                        </FormAcao>
                      </details>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="gestao-subtitulo">Contas <span className="selo">{contas.length}</span></h2>
            <ul className="lista">
              {contas.map((u) => {
                const proprio = u.id === eu.id;
                return (
                  <li key={u.id} className="conta">
                    <div className="conta-cabeca">
                      <span className="gestao-avatar" aria-hidden="true">{u.nome.trim().charAt(0).toUpperCase()}</span>
                      <div>
                        <strong>{u.nome}{proprio && " (você)"}</strong>
                        <span className="data">{u.email} · {u.setor}</span>
                      </div>
                      <Papeis u={u} />
                    </div>
                    {proprio ? (
                      <p className="ajuda" style={{ margin: 0 }}>Seus papéis só podem ser alterados por outro administrador.</p>
                    ) : (
                      <details className="conta-detalhes">
                        <summary>Gerenciar acesso</summary>
                        <div className="conta-acoes">
                          {u.ativo && (
                            <FormAcao acao={acaoPapeis} campos={{ id: u.id }} className="papeis">
                              <span className="legenda">Papéis de editor</span>
                              <label className="opcao"><input type="checkbox" name="editorNoticias" defaultChecked={u.editorNoticias} />Editor de notícias: publica e edita notícias</label>
                              <label className="opcao"><input type="checkbox" name="editorTic" defaultChecked={u.editorTic} />Editor TIC: tutoriais e ramais</label>
                              <button type="submit" className="botao-pequeno">Salvar papéis</button>
                            </FormAcao>
                          )}
                          <div className="acoes-editor" style={{ margin: 0 }}>
                            {u.ativo && (
                              <FormAcao acao={acaoAdministrador} campos={{ id: u.id, admin: u.administrador ? "false" : "true" }}>
                                <button type="submit" className="secundario">
                                  <Icone nome="escudo" />{u.administrador ? "Remover administrador" : "Tornar administrador"}
                                </button>
                              </FormAcao>
                            )}
                            {u.ativo && <NovoLink id={u.id} />}
                            <FormAcao acao={acaoAlterarAtivo} campos={{ id: u.id, ativo: u.ativo ? "false" : "true" }}>
                              <button type="submit" className={u.ativo ? "perigo" : "secundario"}>{u.ativo ? "Desativar conta" : "Reativar conta"}</button>
                            </FormAcao>
                          </div>
                        </div>
                      </details>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <section className="painel">
          <h2>Novo usuário</h2>
          <p className="ajuda" style={{ marginTop: 0, marginBottom: "1rem" }}>Gera um link de uso único (48 horas) para a pessoa criar a senha.</p>
          <FormularioUsuario />
          <h3 className="legenda" style={{ marginTop: "1.5rem" }}>O que cada papel permite</h3>
          <dl className="contatos papeis-legenda">
            <div><dt>Administrador</dt><dd>Tudo, inclusive usuários, permissões e reservas do auditório.</dd></div>
            <div><dt>Editor de notícias</dt><dd>Somente notícias e categorias.</dd></div>
            <div><dt>Editor TIC</dt><dd>Somente tutoriais, assuntos, ramais e manuais.</dd></div>
            <div><dt>Setor Gabinete</dt><dd>Automático para contas com o setor “Gabinete”: agenda e aprovação das reservas do auditório. Os administradores continuam com o mesmo acesso.</dd></div>
          </dl>
        </section>
      </div>
    </>
  );
}
