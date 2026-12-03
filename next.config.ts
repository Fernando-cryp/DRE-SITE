import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // Permite o envio de PDFs de até 20 MB (o padrão do Next.js é 1 MB).
  // Envios grandes fora da área de gestão são recusados antes, em src/proxy.ts.
  experimental: { serverActions: { bodySizeLimit: "21mb" } },
  images: {
    // Somente as capas de notícias (servidas pela própria aplicação) são otimizadas.
    localPatterns: [{ pathname: "/noticias/*/capa" }, { pathname: "/_next/static/media/**", search: "" }],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86400,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default config;
