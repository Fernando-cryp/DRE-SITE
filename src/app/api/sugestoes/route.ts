import { consulta } from "@/db";
import { carregar, sugestoes, type Acervo } from "@/modules/busca/servico";

export const dynamic = "force-dynamic";

// O campo de busca pede sugestões a cada pausa na digitação: o acervo (só itens públicos) fica 20 s em memória
// para não consultar o banco a cada letra. Mudanças feitas na gestão aparecem aqui em até 20 s.
const VALIDADE = 20_000;
let guardado: { acervo: Acervo; ate: number } | null = null;

async function acervo() {
  if (!guardado || guardado.ate < Date.now()) guardado = { acervo: await carregar(consulta), ate: Date.now() + VALIDADE };
  return guardado.acervo;
}

const AREAS = ["manuais", "tutoriais", "ramais"] as const;

/** GET /api/sugestoes?q=sei&em=manuais → até 8 itens públicos mais próximos do que foi digitado. */
export async function GET(pedido: Request) {
  const parametros = new URL(pedido.url).searchParams;
  const busca = (parametros.get("q") ?? "").trim().slice(0, 100);
  const em = AREAS.find((a) => a === parametros.get("em"));
  if (busca.length < 2) return Response.json({ itens: [] });
  try {
    return Response.json({ itens: sugestoes(await acervo(), busca, 8, em) }, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    console.error("Sugestões de busca: falha ao consultar o banco:", erro);
    return Response.json({ itens: [] }, { status: 503 });
  }
}
