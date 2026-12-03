import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { migracoesPendentes } from "../src/lib/migracoes.ts";

const pasta = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "db", "migrations");

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("Defina DATABASE_URL no arquivo .env");
  const cliente = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await cliente.connect();
  try {
    await cliente.query(
      "CREATE TABLE IF NOT EXISTS _migracoes (nome text PRIMARY KEY, aplicada_em timestamptz NOT NULL DEFAULT now())",
    );
    const { rows } = await cliente.query<{ nome: string }>("SELECT nome FROM _migracoes");
    const pendentes = migracoesPendentes(await readdir(pasta), rows.map((r) => r.nome));
    for (const nome of pendentes) {
      const sql = await readFile(path.join(pasta, nome), "utf8");
      await cliente.query("BEGIN");
      try {
        await cliente.query(sql);
        await cliente.query("INSERT INTO _migracoes (nome) VALUES ($1)", [nome]);
        await cliente.query("COMMIT");
        console.log("Aplicada:", nome);
      } catch (erro) {
        await cliente.query("ROLLBACK");
        throw erro;
      }
    }
    console.log(pendentes.length ? "Banco atualizado." : "Nada a aplicar.");
  } finally {
    await cliente.end();
  }
}

main().catch((erro) => {
  console.error(erro.message);
  process.exit(1);
});
