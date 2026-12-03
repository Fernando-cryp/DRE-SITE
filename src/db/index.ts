import { Pool } from "pg";
import { env } from "@/lib/env";

const global_ = globalThis as unknown as { pool?: Pool };

export function pool(): Pool {
  if (!global_.pool) {
    global_.pool = new Pool({
      connectionString: env().DATABASE_URL,
      connectionTimeoutMillis: 3000,
    });
    // Sem este tratamento, a queda de uma conexão ociosa (banco reiniciado, rede) derruba o processo inteiro.
    // O pool descarta a conexão com problema e abre outra no próximo pedido.
    global_.pool.on("error", (erro) => console.error("Banco de dados: conexão ociosa perdida:", erro.message));
  }
  return global_.pool;
}

/** SQL parametrizado ($1, $2...), usado pelos módulos. */
export async function consulta(sql: string, valores: unknown[] = []) {
  return (await pool().query(sql, valores)).rows;
}
