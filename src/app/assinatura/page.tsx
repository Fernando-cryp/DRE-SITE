import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import { GeradorAssinatura } from "@/components/GeradorAssinatura";
import { Titulo } from "@/components/Titulo";
import { consulta } from "@/db";
import { exigirUsuario } from "@/lib/sessao";
import { listar, TRONCO } from "@/modules/ramais/servico";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Assinatura de e-mail",
  description: "Gere a assinatura de e-mail no modelo oficial da DRE Pirituba/Jaraguá.",
  robots: { index: false },
};

/** O logo vai embutido na assinatura copiada: assim aparece para quem recebe, mesmo com o portal só na rede da DRE. */
async function logoEmbutido() {
  const arquivo = await readFile(path.join(process.cwd(), "public", "assinatura", "logo-sme.png"));
  return `data:image/png;base64,${arquivo.toString("base64")}`;
}

export default async function Assinatura() {
  const usuario = await exigirUsuario();
  const [logo, ramais] = await Promise.all([
    logoEmbutido(),
    listar(consulta).catch((erro) => { console.error("Falha ao ler os ramais:", erro); return []; }),
  ]);
  return (
    <>
      <Titulo
        titulo="Assinatura de e-mail"
        trilha={[{ href: "/suporte", rotulo: "Suporte" }]}
        texto="Preencha os seus dados, confira a prévia e copie a assinatura no modelo oficial da DRE."
      />
      <div className="faixa secao">
        <GeradorAssinatura
          logo={logo}
          tronco={TRONCO}
          ramais={ramais.map((r) => ({ setor: r.setor, numeros: r.numeros }))}
          inicial={{ nome: usuario.nome, email: usuario.email, setor: usuario.setor }}
        />
      </div>
    </>
  );
}
