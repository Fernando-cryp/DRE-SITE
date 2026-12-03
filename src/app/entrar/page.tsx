import Link from "next/link";
import { redirect } from "next/navigation";
import { FormularioEntrar } from "@/components/FormulariosAcesso";
import { Icone } from "@/components/Icones";
import { usuarioAtual } from "@/lib/sessao";

export const metadata = { title: "Entrar", robots: { index: false } };

export default async function Entrar({ searchParams }: { searchParams: Promise<{ senha?: string }> }) {
  if (await usuarioAtual()) redirect("/");
  const { senha } = await searchParams;
  return (
    <div className="acesso">
      <div className="acesso-cartao">
        <span className="acesso-icone"><Icone nome="cadeado" /></span>
        <h1>Entrar no portal</h1>
        <p className="ajuda">Acesso para servidores da DRE: pedidos do auditório e gestão de conteúdo.</p>
        {senha === "criada" && <p className="aviso aviso-ok" role="status">Senha criada. Agora você já pode entrar.</p>}
        <FormularioEntrar />
        <p className="ajuda">Esqueceu a senha? Peça um novo link à equipe de TIC. Não use aqui a sua senha da SME.</p>
        <p className="acesso-rodape">Ainda não tem conta? <Link href="/cadastro">Crie seu cadastro</Link></p>
      </div>
    </div>
  );
}
