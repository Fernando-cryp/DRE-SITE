import Link from "next/link";
import { redirect } from "next/navigation";
import { FormularioCadastro } from "@/components/FormulariosAcesso";
import { Icone } from "@/components/Icones";
import { config } from "@/lib/config";
import { usuarioAtual } from "@/lib/sessao";

export const metadata = { title: "Criar cadastro", robots: { index: false } };

export default async function Cadastro() {
  if (await usuarioAtual()) redirect("/");
  return (
    <div className="acesso">
      <div className="acesso-cartao">
        <span className="acesso-icone"><Icone nome="usuario" /></span>
        <h1>Criar cadastro</h1>
        <p className="ajuda">Use o seu e-mail institucional. O TIC confere e aprova o cadastro antes de você poder entrar.</p>
        <FormularioCadastro dominios={config().dominios} />
        <p className="aviso aviso-info">Crie uma senha exclusiva do portal, diferente da que você usa na SME.</p>
        <p className="acesso-rodape">Já tem cadastro? <Link href="/entrar">Entrar</Link></p>
      </div>
    </div>
  );
}
