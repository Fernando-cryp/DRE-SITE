import Image from "next/image";
import { logos } from "@/lib/logos";

/** Topo dos cartões de acesso (entrar, cadastro, definir senha): logotipo oficial vertical colorido, para fundo claro. */
export function MarcaAcesso() {
  return <Image src={logos.verticalFundoClaro} alt="Prefeitura de São Paulo" className="acesso-logo" sizes="150px" priority />;
}
