import { conferirSenha, gerarHash, hashToken, novoToken, TAMANHO_MAXIMO, TAMANHO_MINIMO } from "./senha.ts";

/** Executa SQL parametrizado e devolve as linhas. */
export type Consulta = (sql: string, valores?: unknown[]) => Promise<Record<string, any>[]>;
export type Usuario = { id: number; nome: string; email: string; setor: string; administrador: boolean; editorTic: boolean; editorNoticias: boolean };

/** Mensagem que pode ser mostrada a quem usa o portal. */
export class ErroDeUso extends Error {}

export const HORAS_SESSAO = 8;
const MAXIMO_TENTATIVAS = 5;
const FALHA_LOGIN = "E-mail ou senha incorretos.";
let hashFalso: Promise<string> | undefined;

export const normalizarEmail = (email: string) => email.trim().toLowerCase();

export function emailPermitido(email: string, dominios: string[]) {
  const partes = normalizarEmail(email).split("@");
  return partes.length === 2 && /^[a-z0-9._+-]+$/.test(partes[0]!) && dominios.includes(partes[1]!);
}

export async function criarUsuario(
  q: Consulta,
  dados: { nome: string; email: string; setor: string; administrador: boolean; editorTic?: boolean; editorNoticias?: boolean },
  dominios: string[],
) {
  const nome = dados.nome.trim().replace(/\s+/g, " ");
  const setor = dados.setor.trim().replace(/\s+/g, " ");
  const email = normalizarEmail(dados.email);
  if (!nome || !setor) throw new ErroDeUso("Informe nome e setor.");
  if (nome.length > 80 || setor.length > 80) throw new ErroDeUso("Nome e setor devem ter até 80 caracteres.");
  if (!emailPermitido(email, dominios)) throw new ErroDeUso(`Use um e-mail @${dominios.join(" ou @")}.`);
  const [linha] = await q(
    `INSERT INTO usuarios (nome, email, setor, administrador, editor_tic, editor_noticias)
     VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (email) DO NOTHING RETURNING id`,
    [nome, email, setor, dados.administrador, Boolean(dados.editorTic), Boolean(dados.editorNoticias)],
  );
  if (!linha) throw new ErroDeUso("Este e-mail já está cadastrado.");
  return Number(linha.id);
}

/**
 * Setor Gabinete: quem é do Gabinete cuida da agenda do auditório (aprovar, recusar e cancelar reservas)
 * automaticamente, sem papel extra. Aceita "Gabinete", "GABINETE", "Gabinete do Diretor"...
 */
export function ehDoGabinete(setor: string) {
  const s = setor.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();
  return /^gabinete\b/.test(s);
}

/** Pode gerir o auditório: administradores (TIC) e o setor Gabinete. */
export const gereAuditorio = (u: Pick<Usuario, "administrador" | "setor"> | null) =>
  Boolean(u && (u.administrador || ehDoGabinete(u.setor)));

/** Booleano vindo do PostgreSQL (true ou "t", conforme o driver). Usado por todos os módulos. */
export const sim = (v: unknown) => v === true || v === "t";

/** Cadastro feito pela própria pessoa. A conta fica inativa até um administrador aprovar. */
export async function cadastrar(
  q: Consulta,
  dados: { nome: string; email: string; setor: string; senha: string },
  dominios: string[],
) {
  const nome = dados.nome.trim().replace(/\s+/g, " ");
  const setor = dados.setor.trim().replace(/\s+/g, " ");
  const email = normalizarEmail(dados.email);
  if (nome.length < 3 || nome.length > 80) throw new ErroDeUso("Informe seu nome completo.");
  if (setor.length < 2 || setor.length > 80) throw new ErroDeUso("Informe o seu setor.");
  if (!emailPermitido(email, dominios)) throw new ErroDeUso(`Use o seu e-mail @${dominios.join(" ou @")}.`);
  if (dados.senha.length < TAMANHO_MINIMO || dados.senha.length > TAMANHO_MAXIMO)
    throw new ErroDeUso(`A senha deve ter de ${TAMANHO_MINIMO} a ${TAMANHO_MAXIMO} caracteres.`);
  const [fila] = await q(
    `SELECT count(*) AS todos, count(*) FILTER (WHERE criado_em > now() - interval '1 hour') AS recentes
     FROM usuarios WHERE aguardando_aprovacao`,
  );
  if (Number(fila!.todos) >= 200 || Number(fila!.recentes) >= 60)
    throw new ErroDeUso("Há muitos cadastros aguardando aprovação. Tente novamente mais tarde.");
  const hash = await gerarHash(dados.senha);
  const [linha] = await q(
    `INSERT INTO usuarios (nome, email, setor, senha_hash, administrador, ativo, aguardando_aprovacao)
     VALUES ($1, $2, $3, $4, false, false, true) ON CONFLICT (email) DO NOTHING RETURNING id`,
    [nome, email, setor, hash],
  );
  if (!linha) throw new ErroDeUso("Este e-mail já tem cadastro. Se ele ainda aguarda aprovação, espere o TIC; se não, entre ou peça um novo link de senha ao TIC.");
}

export async function aprovarCadastro(q: Consulta, usuarioId: number) {
  await q("UPDATE usuarios SET ativo = true, aguardando_aprovacao = false WHERE id = $1 AND aguardando_aprovacao", [usuarioId]);
}

export async function recusarCadastro(q: Consulta, usuarioId: number) {
  await q("DELETE FROM usuarios WHERE id = $1 AND aguardando_aprovacao", [usuarioId]);
}

export async function cadastrosPendentes(q: Consulta) {
  const linhas = await q("SELECT id, nome, email, setor FROM usuarios WHERE aguardando_aprovacao ORDER BY criado_em");
  return linhas.map((l) => ({ id: Number(l.id), nome: String(l.nome), email: String(l.email), setor: String(l.setor) }));
}

/** Link de uso único para criar ou trocar a senha. Invalida os anteriores. */
export async function criarConvite(q: Consulta, usuarioId: number) {
  const token = novoToken();
  await q("DELETE FROM convites WHERE usuario_id = $1", [usuarioId]);
  await q(
    "INSERT INTO convites (token_hash, usuario_id, expira_em) VALUES ($1, $2, now() + interval '48 hours')",
    [hashToken(token), usuarioId],
  );
  return token;
}

export async function definirSenha(q: Consulta, token: string, senha: string) {
  if (senha.length < TAMANHO_MINIMO || senha.length > TAMANHO_MAXIMO)
    throw new ErroDeUso(`A senha deve ter de ${TAMANHO_MINIMO} a ${TAMANHO_MAXIMO} caracteres.`);
  const hash = await gerarHash(senha);
  // Um único comando: o link não pode ser usado duas vezes.
  const [linha] = await q(
    `WITH c AS (
       UPDATE convites SET usado_em = now()
       WHERE token_hash = $1 AND usado_em IS NULL AND expira_em > now()
       RETURNING usuario_id)
     UPDATE usuarios u SET senha_hash = $2 FROM c WHERE u.id = c.usuario_id AND u.ativo RETURNING u.id, u.email`,
    [hashToken(token), hash],
  );
  if (!linha) throw new ErroDeUso("Link inválido ou vencido. Peça um novo ao administrador.");
  await q("DELETE FROM sessoes WHERE usuario_id = $1", [linha.id]);
  await q("DELETE FROM tentativas_login WHERE email = $1", [linha.email]);
}

export async function entrar(q: Consulta, emailInformado: string, senha: string) {
  const email = normalizarEmail(emailInformado).slice(0, 254);
  await q("DELETE FROM tentativas_login WHERE criado_em < now() - interval '15 minutes'");
  // Registra antes de conferir, para que envios simultâneos também contem.
  await q("INSERT INTO tentativas_login (email) VALUES ($1)", [email]);
  const [total] = await q("SELECT count(*) AS n FROM tentativas_login WHERE email = $1", [email]);
  if (Number(total!.n) > MAXIMO_TENTATIVAS) throw new ErroDeUso("Muitas tentativas. Aguarde 15 minutos.");

  const [u] = await q("SELECT id, senha_hash, ativo, aguardando_aprovacao FROM usuarios WHERE email = $1", [email]);
  // Confere um hash mesmo sem usuário, para o tempo de resposta não revelar cadastros.
  hashFalso ??= gerarHash(novoToken());
  const confere = await conferirSenha(senha.slice(0, TAMANHO_MAXIMO), u?.senha_hash || (await hashFalso));
  if (!u?.senha_hash || !confere) throw new ErroDeUso(FALHA_LOGIN);
  // Só quem acertou a senha fica sabendo que o cadastro está aguardando.
  if (!sim(u.ativo)) throw new ErroDeUso(sim(u.aguardando_aprovacao) ? "Seu cadastro ainda aguarda a aprovação do TIC." : FALHA_LOGIN);

  await q("DELETE FROM tentativas_login WHERE email = $1", [email]);
  await q("DELETE FROM sessoes WHERE expira_em < now()");
  const token = novoToken();
  await q(
    `INSERT INTO sessoes (token_hash, usuario_id, expira_em) VALUES ($1, $2, now() + interval '${HORAS_SESSAO} hours')`,
    [hashToken(token), u.id],
  );
  return token;
}

export async function usuarioDaSessao(q: Consulta, token: string): Promise<Usuario | null> {
  const [u] = await q(
    `SELECT u.id, u.nome, u.email, u.setor, u.administrador, u.editor_tic, u.editor_noticias FROM sessoes s
     JOIN usuarios u ON u.id = s.usuario_id
     WHERE s.token_hash = $1 AND s.expira_em > now() AND u.ativo`,
    [hashToken(token)],
  );
  if (!u) return null;
  return {
    id: Number(u.id), nome: u.nome, email: u.email, setor: u.setor,
    administrador: sim(u.administrador), editorTic: sim(u.editor_tic), editorNoticias: sim(u.editor_noticias),
  };
}

export async function sair(q: Consulta, token: string) {
  await q("DELETE FROM sessoes WHERE token_hash = $1", [hashToken(token)]);
}

export async function alterarAtivo(q: Consulta, usuarioId: number, ativo: boolean) {
  await q("UPDATE usuarios SET ativo = $2 WHERE id = $1", [usuarioId, ativo]);
  if (!ativo) {
    await q("DELETE FROM sessoes WHERE usuario_id = $1", [usuarioId]);
    await q("DELETE FROM convites WHERE usuario_id = $1", [usuarioId]);
  }
}

export async function definirAdministrador(q: Consulta, usuarioId: number, administrador: boolean) {
  await q("UPDATE usuarios SET administrador = $2 WHERE id = $1", [usuarioId, administrador]);
}

/** Papéis de editor de um usuário já aprovado. Não altera o acesso de administrador. */
export async function definirPapeis(q: Consulta, usuarioId: number, papeis: { editorTic: boolean; editorNoticias: boolean }) {
  const [linha] = await q(
    "UPDATE usuarios SET editor_tic = $2, editor_noticias = $3 WHERE id = $1 AND NOT aguardando_aprovacao RETURNING id",
    [usuarioId, papeis.editorTic, papeis.editorNoticias],
  );
  if (!linha) throw new ErroDeUso("Usuário não encontrado.");
}

export type Conta = Usuario & { ativo: boolean; temSenha: boolean };

/** Contas aprovadas, para a tela de usuários. */
export async function listarContas(q: Consulta): Promise<Conta[]> {
  const linhas = await q(
    `SELECT id, nome, email, setor, administrador, editor_tic, editor_noticias, ativo, senha_hash IS NOT NULL AS tem_senha
     FROM usuarios WHERE NOT aguardando_aprovacao ORDER BY ativo DESC, lower(nome)`,
  );
  return linhas.map((u) => ({
    id: Number(u.id), nome: u.nome, email: u.email, setor: u.setor,
    administrador: sim(u.administrador), editorTic: sim(u.editor_tic), editorNoticias: sim(u.editor_noticias),
    ativo: sim(u.ativo), temSenha: sim(u.tem_senha),
  }));
}
