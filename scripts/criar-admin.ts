// Uso: npm run admin:criar -- email@dominio "Nome Completo" "Setor"
import pg from "pg";
import { config } from "../src/lib/config.ts";
import { criarConvite, criarUsuario, normalizarEmail } from "../src/modules/usuarios/servico.ts";

async function main() {
  const [email, nome, setor] = process.argv.slice(2);
  if (!email || !nome || !setor) throw new Error('Uso: npm run admin:criar -- email "Nome" "Setor"');
  const cliente = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await cliente.connect();
  try {
    const q = async (sql: string, valores: unknown[] = []) => (await cliente.query(sql, valores)).rows;
    const [existente] = await q("SELECT id, administrador, ativo FROM usuarios WHERE email = $1", [normalizarEmail(email)]);
    if (existente && !(existente.administrador && existente.ativo))
      throw new Error("Este e-mail já existe e não é um administrador ativo.");
    const id = existente
      ? Number(existente.id)
      : await criarUsuario(q, { nome, email, setor, administrador: true }, config().dominios);
    const token = await criarConvite(q, id);
    console.log(`Abra em até 48 horas:\n${config().url}/definir-senha?token=${token}`);
  } finally {
    await cliente.end();
  }
}

main().catch((erro) => {
  console.error(erro.message);
  process.exit(1);
});
