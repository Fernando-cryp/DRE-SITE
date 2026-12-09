import type { MetadataRoute } from "next";
import { config } from "@/lib/config";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const base = config().url;
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/assinatura", "/entrar", "/cadastro", "/definir-senha", "/busca", "/api/"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
