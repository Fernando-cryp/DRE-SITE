import { pool } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await pool().query("SELECT 1");
    return Response.json({ aplicacao: "ok", banco: "ok" });
  } catch (erro) {
    console.error("Falha ao acessar o banco:", erro);
    return Response.json({ aplicacao: "ok", banco: "indisponivel" }, { status: 503 });
  }
}
