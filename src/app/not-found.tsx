import Link from "next/link";
import { Icone } from "@/components/Icones";

export const metadata = { title: "Página não encontrada", robots: { index: false } };

export default function NaoEncontrada() {
  return (
    <div className="faixa">
      <div className="estado-pagina">
        <Icone nome="lupa" />
        <p className="codigo-estado">ERRO 404</p>
        <h1>Página não encontrada</h1>
        <p>O endereço pode ter mudado, a página pode ter sido removida ou o link está digitado errado.</p>
        <form action="/busca" className="busca" role="search">
          <label htmlFor="busca-404" className="oculto">Buscar no portal</label>
          <div className="busca-campo">
            <Icone nome="lupa" />
            <input id="busca-404" name="q" type="search" placeholder="Buscar no portal" maxLength={100} />
            <button type="submit">Buscar</button>
          </div>
        </form>
        <p className="acoes-editor">
          <Link href="/" className="botao">Voltar ao início</Link>
          <Link href="/noticias">Notícias</Link>
          <Link href="/tutoriais">Tutoriais</Link>
          <Link href="/ramais">Ramais</Link>
        </p>
      </div>
    </div>
  );
}
