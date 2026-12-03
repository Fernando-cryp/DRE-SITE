import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const OPCOES = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };
export const TAMANHO_MINIMO = 10;
export const TAMANHO_MAXIMO = 128;

/**
 * Cada cálculo usa cerca de 128 MB de memória (N=2^17, r=8). A força do hash é mantida;
 * o que se limita é quantos cálculos rodam ao mesmo tempo, para muitos logins simultâneos
 * não esgotarem a memória do servidor. Os demais esperam a vez numa fila curta.
 */
export const SIMULTANEOS = 2;
const LIMITE_FILA = 64;
let emUso = 0;
const fila: (() => void)[] = [];

async function naVez<T>(tarefa: () => Promise<T>): Promise<T> {
  if (emUso < SIMULTANEOS) emUso++;
  else {
    if (fila.length >= LIMITE_FILA) throw new Error("Servidor ocupado verificando senhas.");
    await new Promise<void>((liberar) => fila.push(liberar)); // a vaga é passada diretamente por quem terminou
  }
  try {
    return await tarefa();
  } finally {
    const proximo = fila.shift();
    if (proximo) proximo();
    else emUso--;
  }
}

/** Para os testes: quantos cálculos estão rodando agora. */
export const calculosEmUso = () => emUso;

function derivar(senha: string, sal: Buffer): Promise<Buffer> {
  return naVez(() => new Promise<Buffer>((ok, falha) =>
    scrypt(senha.normalize("NFKC"), sal, 64, OPCOES, (erro, chave) => (erro ? falha(erro) : ok(chave))),
  ));
}

export async function gerarHash(senha: string) {
  const sal = randomBytes(16);
  return `scrypt$${sal.toString("base64")}$${(await derivar(senha, sal)).toString("base64")}`;
}

export async function conferirSenha(senha: string, guardado: string) {
  const [tipo, sal, chave] = guardado.split("$");
  if (tipo !== "scrypt" || !sal || !chave) return false;
  const esperado = Buffer.from(chave, "base64");
  const obtido = await derivar(senha, Buffer.from(sal, "base64"));
  return esperado.length === obtido.length && timingSafeEqual(esperado, obtido);
}

export const novoToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
