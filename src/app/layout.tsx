import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Work_Sans } from "next/font/google";
import { Cabecalho } from "@/components/Cabecalho";
import { Rodape } from "@/components/Rodape";
import { config } from "@/lib/config";
import { instituicao } from "@/lib/instituicao";
import { temGestao, usuarioAtual } from "@/lib/sessao";
import "./globals.css";
import "./estilos/01-base.css";
import "./estilos/02-layout.css";
import "./estilos/03-componentes.css";
import "./estilos/04-paginas.css";
import "./estilos/05-responsivo.css";
import "./estilos/06-gestao.css";
import "./estilos/07-impressao.css";

// Work Sans: a fonte em que o Manual de Identidade Visual 2025 da Prefeitura é diagramado.
// As fontes do logotipo (Franklin Gothic, Bengasi, Futura) são exclusivas dele e não são usadas em texto.
const fonte = Work_Sans({ subsets: ["latin"], variable: "--fonte", display: "swap" });

const descricao = "Notícias da DRE, tutoriais de TIC, ramais dos setores e reserva do auditório da Diretoria Regional de Educação Pirituba/Jaraguá.";

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(config().url),
    title: { default: `Portal ${instituicao.sigla}`, template: `%s | ${instituicao.sigla}` },
    description: descricao,
    applicationName: `Portal ${instituicao.sigla}`,
    openGraph: {
      type: "website", locale: "pt_BR", siteName: `Portal ${instituicao.sigla}`,
      title: `Portal ${instituicao.sigla}`, description: descricao,
    },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = { themeColor: "#17375f", colorScheme: "light" };

export default async function Layout({ children }: { children: ReactNode }) {
  const usuario = await usuarioAtual();
  const gestao = temGestao(usuario);
  return (
    <html lang="pt-BR" className={fonte.variable}>
      <body>
        <Cabecalho
          usuario={usuario && { nome: usuario.nome, gestao }}
          sigla={instituicao.sigla}
        />
        <main id="conteudo" tabIndex={-1}>{children}</main>
        <Rodape logado={Boolean(usuario)} gestao={gestao} />
      </body>
    </html>
  );
}
