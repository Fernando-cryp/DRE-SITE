import type { MetadataRoute } from "next";
import { consulta } from "@/db";
import { config } from "@/lib/config";
import { enderecosPublicos as noticiasPublicas } from "@/modules/noticias/servico";
import { enderecosPublicos as tutoriaisPublicos } from "@/modules/tutoriais/servico";

// Gerado a cada pedido: inclui só notícias e tutoriais já visíveis ao público.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = config().url;
  const fixas: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/noticias`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/tutoriais`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/ramais`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/manuais`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/auditorio`, changeFrequency: "daily", priority: 0.6 },
    { url: `${base}/suporte`, changeFrequency: "monthly", priority: 0.6 },
  ];
  try {
    // Só endereço e data de atualização: os textos não são lidos do banco.
    const [noticias, tutoriais] = await Promise.all([noticiasPublicas(consulta), tutoriaisPublicos(consulta)]);
    return [
      ...fixas,
      ...noticias.map((n) => ({ url: `${base}/noticias/${n.slug}`, lastModified: n.atualizadoEm, changeFrequency: "monthly" as const, priority: 0.7 })),
      ...tutoriais.map((t) => ({ url: `${base}/tutoriais/${t.slug}`, lastModified: t.atualizadoEm, changeFrequency: "monthly" as const, priority: 0.6 })),
    ];
  } catch (erro) {
    console.error("Sitemap: falha ao consultar o banco:", erro);
    return fixas;
  }
}
