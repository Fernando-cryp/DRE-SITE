import { NextResponse, type NextRequest } from "next/server";
import { config as configuracao } from "@/lib/config";
import { COOKIE_SESSAO } from "@/lib/cookie";

/** Envios fora da gestão (login, cadastro, pedidos) são pequenos; só a gestão envia PDFs e imagens. */
const LIMITE_ENVIO_PUBLICO = 1024 * 1024;
/**
 * A capa da notícia é uma imagem, não uma página: recebe a CSP de arquivo (a mesma que a rota define),
 * inclusive nas respostas de erro. O PDF dos tutoriais continua com a CSP de página, como antes.
 */
const CAPA_DE_NOTICIA = /^\/noticias\/[^/]+\/capa$/;
const CSP_DE_ARQUIVO = "default-src 'none'; sandbox";

function politicaDeSeguranca(nonce: string, https: boolean) {
  const desenvolvimento = process.env.NODE_ENV === "development";
  return [
    "default-src 'self'",
    // Só scripts com o nonce desta resposta (o Next.js aplica o nonce aos próprios scripts).
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${desenvolvimento ? " 'unsafe-eval'" : ""}`,
    // Estilos inline vêm das fontes do Next.js e de atributos style; não executam código.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    // Portal na Vercel: a gestão envia PDFs do navegador direto ao Vercel Blob (src/components/envioDireto.ts).
    `connect-src 'self'${process.env.BLOB_READ_WRITE_TOKEN ? " https://vercel.com" : ""}`,
    "frame-src https://www.youtube-nocookie.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(https ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

export function proxy(pedido: NextRequest) {
  const { pathname } = pedido.nextUrl;
  const gestao = pathname === "/admin" || pathname.startsWith("/admin/");

  if (pedido.method === "POST" && !gestao) {
    const tamanho = pedido.headers.get("content-length");
    if (tamanho === null) return new NextResponse("Informe o tamanho do envio.", { status: 411 });
    if (Number(tamanho) > LIMITE_ENVIO_PUBLICO) return new NextResponse("Envio grande demais.", { status: 413 });
  }

  // Sem cookie de sessão não há o que conferir: vai direto ao login, com status 307.
  // Quem tem cookie segue; cada página confere a sessão e a permissão no banco.
  if (gestao && !pedido.cookies.has(COOKIE_SESSAO)) {
    return NextResponse.redirect(new URL("/entrar", pedido.url));
  }

  const https = configuracao().cookieSeguro;
  const resposta = CAPA_DE_NOTICIA.test(pathname) ? comPoliticaDeArquivo() : comPoliticaDePagina(pedido, https);
  // HSTS só quando o portal está publicado com HTTPS (APP_URL com https://).
  if (https) resposta.headers.set("Strict-Transport-Security", "max-age=31536000");
  return resposta;
}

function comPoliticaDeArquivo() {
  const resposta = NextResponse.next();
  resposta.headers.set("Content-Security-Policy", CSP_DE_ARQUIVO);
  return resposta;
}

/** CSP com nonce, aplicada ao pedido (o Next.js lê o nonce dali) e à resposta. */
function comPoliticaDePagina(pedido: NextRequest, https: boolean) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = politicaDeSeguranca(nonce, https);
  const cabecalhos = new Headers(pedido.headers);
  cabecalhos.set("x-nonce", nonce);
  cabecalhos.set("Content-Security-Policy", csp);
  const resposta = NextResponse.next({ request: { headers: cabecalhos } });
  resposta.headers.set("Content-Security-Policy", csp);
  return resposta;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico|icon.svg|logo-prefeitura-sp.png|logos/|fotos/).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
