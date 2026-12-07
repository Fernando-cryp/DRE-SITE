import Image from "next/image";
import Link from "next/link";
import { instituicao as i } from "@/lib/instituicao";
import { logos } from "@/lib/logos";

/**
 * Rodapé na faixa do azul institucional, com o logotipo oficial para fundo escuro.
 * Mostra apenas os dados oficiais já cadastrados em src/lib/instituicao.ts.
 */
export function Rodape({ logado, gestao }: { logado: boolean; gestao: boolean }) {
  const atendimento = [i.endereco, i.horario, i.email].some(Boolean);
  return (
    <footer className="rodape">
      <div className="faixa rodape-grade">
        <div className="rodape-marca">
          <Image src={logos.horizontalFundoEscuro} alt={i.vinculo} className="rodape-logo" sizes="220px" />
          <strong>{i.nome}</strong>
          {i.redes.length > 0 && (
            <ul className="rodape-links" aria-label="Redes sociais oficiais">
              {i.redes.map((r) => <li key={r.url}><a href={r.url} rel="noopener noreferrer" target="_blank">{r.nome}</a></li>)}
            </ul>
          )}
        </div>

        <nav aria-label="Conteúdo do portal">
          <p className="rodape-titulo">Portal</p>
          <ul className="rodape-links rodape-colunas">
            <li><Link href="/noticias">Notícias</Link></li>
            <li><Link href="/tutoriais">Tutoriais</Link></li>
            <li><Link href="/manuais">Manuais</Link></li>
            <li><Link href="/ramais">Ramais</Link></li>
            <li><Link href="/auditorio">Auditório</Link></li>
            <li><Link href="/suporte">Suporte</Link></li>
            <li><Link href="/busca">Buscar</Link></li>
          </ul>
        </nav>

        <div>
          <p className="rodape-titulo">Atendimento</p>
          <p>Telefone geral</p>
          <p className="rodape-tel">{i.telefone}</p>
          {atendimento && (
            <address className="rodape-links rodape-mais">
              {i.endereco && <span>{i.endereco}</span>}
              {i.horario && <span>{i.horario}</span>}
              {i.email && <a href={`mailto:${i.email}`}>{i.email}</a>}
            </address>
          )}
          <p className="rodape-mais"><Link href="/ramais">Ramais dos setores</Link></p>
        </div>

        <nav aria-label="Acesso">
          <p className="rodape-titulo">Acesso</p>
          <ul className="rodape-links">
            {logado ? (
              gestao && <li><Link href="/admin">Gestão do portal</Link></li>
            ) : (
              <>
                <li><Link href="/entrar">Entrar</Link></li>
                <li><Link href="/cadastro">Criar cadastro</Link></li>
              </>
            )}
            <li><Link href="/auditorio">Pedir o auditório</Link></li>
          </ul>
        </nav>
      </div>
      <div className="rodape-fim">
        <div className="faixa rodape-base">
          <span>© {new Date().getFullYear()} {i.sigla}, {i.vinculo}</span>
          <span>Portal mantido pela equipe de TIC da DRE.</span>
        </div>
      </div>
    </footer>
  );
}
