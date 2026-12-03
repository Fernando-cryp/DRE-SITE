import { FormularioSenha } from "@/components/FormulariosAcesso";
import { Icone } from "@/components/Icones";

export const metadata = { title: "Criar senha", robots: { index: false } };

export default async function DefinirSenha({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <div className="acesso">
      <div className="acesso-cartao">
        <span className="acesso-icone"><Icone nome="cadeado" /></span>
        <h1>Criar senha do portal</h1>
        {token ? (
          <>
            <p className="ajuda">Escolha uma senha com pelo menos 10 caracteres, diferente da que você usa na SME.</p>
            <FormularioSenha token={String(token).slice(0, 200)} />
          </>
        ) : (
          <p className="aviso aviso-erro">Link incompleto. Peça um novo à equipe de TIC.</p>
        )}
      </div>
    </div>
  );
}
